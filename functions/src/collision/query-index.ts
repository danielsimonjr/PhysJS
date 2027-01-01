/** A fixed scene snapshot for workloads with many queries per world update. */
import { activeCollider } from '../world/handles';
import {
  BODY_FIELDS,
  COLLISION_DEFAULTS,
  type Aabb,
  type ColliderHandle,
  type ColliderRecord,
  type NumericInput,
  type ShapeDescriptor,
  type World,
} from '@danielsimonjr/physjs-core';
import { copyShape, requireWorldShape } from '../world/colliders';
import { PLANAR_VIEWS, readWorldRotation, readWorldVector } from '../world/planar';
import { aabbOverlap, colliderAabb, poseAabb } from './broadphase';
import { bodyPose, composeColliderPose, makePose } from './pose';
import { castMotion } from './rigid-sweep';
import { halfSpaceBounds, isHalfSpace } from './half-space';
import { moverSlop } from './planes';
import { kernelOf } from './shape-kernels';
import { validateShape } from './shapes';
import { normalizeRay } from './local-ray';
import { checkedMask } from './interaction';
import { markPreFilteredScene } from './query-bvh';
import * as bodyQueries from './body-queries';
import * as queries from './queries';

type Indexed<F> = F extends (world: World, ...args: infer A) => infer R ? (...args: A) => R : never;
/** Spatial index used to find candidates for scene queries. */
export interface QueryIndex {
  /** Counts complete captures. Creation captures revision one. */
  readonly revision: number;
  /** Captured simulation time, in seconds. */
  readonly time: number;
  /** Captured step count. */
  readonly steps: number;
  /** Number of enabled colliders in this capture. */
  readonly size: number;
  /** Atomically replace the tree with a new capture of the same source world. */
  refresh(): void;
  raycast: Indexed<typeof queries.raycast>;
  raycastAll: Indexed<typeof queries.raycastAll>;
  visitRayHits: Indexed<typeof queries.visitRayHits>;
  pointQuery: Indexed<typeof queries.pointQuery>;
  projectPoint: Indexed<typeof queries.projectPoint>;
  projectPointAndGetFeature: Indexed<typeof queries.projectPointAndGetFeature>;
  queryAabb: Indexed<typeof queries.queryAabb>;
  overlap: Indexed<typeof queries.overlap>;
  overlapBody: Indexed<typeof queries.overlapBody>;
  castBody: Indexed<typeof bodyQueries.castBody>;
  castBodyAll: Indexed<typeof bodyQueries.castBodyAll>;
  raycastBody: Indexed<typeof bodyQueries.raycastBody>;
  shapeCastBody: Indexed<typeof bodyQueries.shapeCastBody>;
  projectPointOnBody: Indexed<typeof bodyQueries.projectPointOnBody>;
  collideMoverBody: Indexed<typeof bodyQueries.collideMoverBody>;
  visitPointHits: Indexed<typeof queries.visitPointHits>;
  visitAabb: Indexed<typeof queries.visitAabb>;
  visitOverlaps: Indexed<typeof queries.visitOverlaps>;
  collideMover: Indexed<typeof queries.collideMover>;
  castMover: Indexed<typeof queries.castMover>;
  shapeCast: Indexed<typeof queries.shapeCast>;
  shapeCastAll: Indexed<typeof queries.shapeCastAll>;
  visitShapeHits: Indexed<typeof queries.visitShapeHits>;
}

type Leaf = { box: Aabb; handle: ColliderHandle };
type Node = Leaf | { box: Aabb; left: Node; right: Node };
type Triple = [number, number, number];
const center = (item: Leaf, k: number) => item.box.min[k]! / 2 + item.box.max[k]! / 2;

/** Split by the widest spread of centroids. A median split keeps coincident boxes balanced. */
function tree(items: Leaf[]): Node {
  if (items.length === 1) return items[0]!;
  const min: Triple = [Infinity, Infinity, Infinity];
  const max: Triple = [-Infinity, -Infinity, -Infinity];
  let axis = 0,
    spread = -1;
  for (let k = 0; k < 3; k++) {
    let lo = Infinity,
      hi = -Infinity;
    for (const item of items) {
      min[k] = Math.min(min[k]!, item.box.min[k]!);
      max[k] = Math.max(max[k]!, item.box.max[k]!);
      const x = center(item, k);
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
    if (hi - lo > spread) {
      axis = k;
      spread = hi - lo;
    }
  }
  items.sort((a, b) => center(a, axis) - center(b, axis) || a.handle - b.handle);
  const mid = Math.floor(items.length / 2);
  return { box: { min, max }, left: tree(items.slice(0, mid)), right: tree(items.slice(mid)) };
}

/** Filter callbacks see these records. Protect both geometry and nested masks. */
function freeze(record: object): void {
  for (const field of Object.values(record)) {
    if (field !== null && typeof field === 'object' && !Object.isFrozen(field)) freeze(field);
  }
  Object.freeze(record);
}

function capture(world: World) {
  // Queries read only the body store, dimensions and colliders. Leave solver
  // caches and application state out of the copy, even on large simulations.
  const scene = {
    ...world,
    bodies: structuredClone(world.bodies),
    colliders: structuredClone(world.colliders),
  };
  const items: Leaf[] = [];
  const planes: Leaf[] = [];
  const raySegments = new Set<ColliderHandle>();
  for (const [handle, record] of scene.colliders.byHandle) {
    if (!activeCollider(scene, record)) continue;
    freeze(record);
    if (record.shape.type === 'segment') raySegments.add(handle);
    const leaves = isHalfSpace(record.shape) ? planes : items;
    const pad = record.shape.type === 'segment' ? COLLISION_DEFAULTS.tolerance : 0;
    leaves.push({ handle, box: colliderAabb(scene, record, pad) });
  }
  return {
    scene,
    planes,
    raySegments,
    root: items.length ? tree(items) : undefined,
    size: items.length + planes.length,
  };
}

function rayTest(
  world: World,
  origin: NumericInput,
  direction: NumericInput,
  limit: number | 'translation' = Infinity
) {
  const p = readWorldVector(world, 'origin', origin);
  const { direction: v, speed } = normalizeRay(readWorldVector(world, 'direction', direction));
  return (box: Aabb) => {
    let start = 0,
      end = limit === 'translation' ? speed : limit;
    for (let k = 0; k < 3; k++) {
      const x = p[k]!,
        d = v[k]!;
      if (d === 0) {
        if (x < box.min[k]! || x > box.max[k]!) return false;
      } else {
        const near = (box.min[k]! - x) / d,
          far = (box.max[k]! - x) / d;
        start = Math.max(start, Math.min(near, far));
        end = Math.min(end, Math.max(near, far));
        if (start > end) return false;
      }
    }
    return true;
  };
}

function bounds(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  rotation?: NumericInput,
  margin = 0
) {
  validateShape(shape);
  requireWorldShape(world, shape);
  const local = copyShape(shape);
  const q =
    rotation === undefined
      ? BODY_FIELDS.rotation.initial
      : readWorldRotation(world, 'rotation', rotation);
  const pose = makePose(readWorldVector(world, 'position', position), q);
  return isHalfSpace(local)
    ? halfSpaceBounds(local, pose, margin)
    : poseAabb(pose, kernelOf(local).halfExtents(local), margin);
}

/** Capture now and retain this state until refresh. Results identify captured handles. */
export function createQueryIndex(world: World): QueryIndex {
  return queryCapture(world).index;
}

/** The Box body queries use captured geometry even outside its original bounds. */
export function queryCapture(world: World) {
  let data = capture(world),
    revision = 1;

  // Use the standard scene queries for filtering, tie-breaking and narrowphase.
  // Ray queries also include the 3-D segments, whose tolerance depends on the ray.
  function select(test: (box: Aabb) => boolean, raySegments?: ReadonlySet<ColliderHandle>): World {
    const { root, scene } = data;
    // Unbounded leaves have no finite centroid for the median split.
    const handles: ColliderHandle[] = data.planes.map((p) => p.handle);
    if (raySegments) for (const handle of raySegments) handles.push(handle);
    function visit(node: Node) {
      if (!test(node.box)) return;
      if ('handle' in node) {
        if (!raySegments?.has(node.handle)) handles.push(node.handle);
      } else {
        visit(node.left);
        visit(node.right);
      }
    }
    if (root) visit(root);
    handles.sort((a, b) => a - b);
    const byHandle = new Map<ColliderHandle, ColliderRecord>();
    for (const h of handles) byHandle.set(h, scene.colliders.byHandle.get(h)!);
    return markPreFilteredScene({ ...scene, colliders: { ...scene.colliders, byHandle } });
  }
  const around = (bounds: Aabb) => select((box) => aabbOverlap(box, bounds));
  function atPoint(point: NumericInput) {
    const p = readWorldVector(data.scene, 'point', point) as Triple;
    return around({ min: p, max: p });
  }
  function inBox(min: NumericInput, max: NumericInput) {
    const lo = readWorldVector(data.scene, 'min', min) as Triple;
    const hi = readWorldVector(data.scene, 'max', max) as Triple;
    return around({ min: lo, max: hi });
  }
  function nearest<T extends queries.PointProjection>(
    point: NumericInput,
    filter: queries.QueryFilter | undefined,
    project: (scene: World) => T | undefined
  ) {
    if (filter?.flags !== undefined) checkedMask('flags', filter.flags);
    // Traverse nearer branches first, using point-box distance to prune
    // subtrees once an exact projection has set an upper bound.
    const { scene, root } = data;
    const p = readWorldVector(scene, 'point', point);
    const distance = (box: Aabb) =>
      Math.hypot(...p.map((x, k) => Math.max(0, box.min[k]! - x, x - box.max[k]!)));
    let best: T | undefined;
    const byHandle = new Map<ColliderHandle, ColliderRecord>();
    const leafScene = markPreFilteredScene({
      ...scene,
      colliders: { ...scene.colliders, byHandle },
    });
    function visit(node: Node, bound: number) {
      if (best && bound > best.distance + COLLISION_DEFAULTS.tolerance) return;
      if ('handle' in node) {
        byHandle.clear();
        byHandle.set(node.handle, scene.colliders.byHandle.get(node.handle)!);
        const hit = project(leafScene);
        if (
          hit &&
          (!best ||
            hit.distance < best.distance ||
            (hit.distance === best.distance && hit.collider < best.collider))
        )
          best = hit;
        return;
      }
      const a = distance(node.left.box),
        b = distance(node.right.box);
      if (a <= b) {
        visit(node.left, a);
        visit(node.right, b);
      } else {
        visit(node.right, b);
        visit(node.left, a);
      }
    }
    for (const plane of data.planes) visit(plane, distance(plane.box));
    if (root) visit(root, distance(root.box));
    return best;
  }
  const index: QueryIndex = {
    get revision() {
      return revision;
    },
    get time() {
      return data.scene.time;
    },
    get steps() {
      return data.scene.steps;
    },
    get size() {
      return data.size;
    },
    refresh() {
      data = capture(world);
      revision++;
    },
    raycast(origin, direction, limit, filter) {
      const scene = select(rayTest(data.scene, origin, direction, limit), data.raySegments);
      return queries.raycast(scene, origin, direction, limit, filter);
    },
    raycastAll(origin, direction, limit, filter) {
      const scene = select(rayTest(data.scene, origin, direction, limit), data.raySegments);
      return queries.raycastAll(scene, origin, direction, limit, filter);
    },
    visitRayHits(origin, translation, visitor, filter) {
      const scene = select(
        rayTest(data.scene, origin, translation, 'translation'),
        data.raySegments
      );
      return queries.visitRayHits(scene, origin, translation, visitor, filter);
    },
    projectPoint(point, filter) {
      if (filter?.solid !== undefined && typeof filter.solid !== 'boolean')
        throw new TypeError('solid must be boolean');
      return nearest(point, filter, (scene) => queries.projectPoint(scene, point, filter));
    },
    projectPointAndGetFeature(point, filter) {
      return nearest(point, filter, (scene) =>
        queries.projectPointAndGetFeature(scene, point, filter)
      );
    },
    pointQuery(point, filter) {
      return queries.pointQuery(atPoint(point), point, filter);
    },
    visitPointHits(point, visitor, filter) {
      return queries.visitPointHits(atPoint(point), point, visitor, filter);
    },
    queryAabb(min, max, filter) {
      return queries.queryAabb(inBox(min, max), min, max, filter);
    },
    visitAabb(min, max, visitor, filter) {
      return queries.visitAabb(inBox(min, max), min, max, visitor, filter);
    },
    overlap(shape, position, rotation, filter) {
      const box = bounds(data.scene, shape, position, rotation);
      return queries.overlap(around(box), shape, position, rotation, filter);
    },
    overlapBody(body, options = {}) {
      const current = bodyPose(data.scene, body);
      const parent =
        options.position === undefined && options.rotation === undefined
          ? current
          : makePose(
              options.position === undefined
                ? current.position
                : readWorldVector(data.scene, 'position', options.position),
              options.rotation === undefined
                ? current.rotation
                : readWorldRotation(data.scene, 'rotation', options.rotation)
            );
      const userPredicate = options.predicate;
      const filter: queries.QueryFilter = {
        ...options,
        predicate: (handle, record) =>
          record.body !== body && (userPredicate === undefined || userPredicate(handle, record)),
      };
      const hits = new Set<ColliderHandle>();
      for (const [, collider] of data.scene.colliders.byHandle) {
        if (collider.body !== body || collider.enabled === false) continue;
        const pose = composeColliderPose(parent, collider);
        const box = isHalfSpace(collider.shape)
          ? halfSpaceBounds(collider.shape, pose, 0)
          : poseAabb(pose, kernelOf(collider.shape).halfExtents(collider.shape), 0);
        const pos = pose.position.slice(0, data.scene.dims);
        const rot =
          data.scene.dims === 2 ? PLANAR_VIEWS.angle.project(pose.rotation) : pose.rotation;
        for (const h of queries.overlap(around(box), collider.shape, pos, rot, filter)) hits.add(h);
      }
      return Array.from(hits).sort((a, b) => a - b);
    },
    castBody(body, displacement, options = {}) {
      const parent = bodyQueries.resolveBodyPose(
        data.scene,
        body,
        options.position,
        options.rotation,
        options.frame
      );
      readWorldVector(data.scene, 'displacement', displacement);
      let best: bodyQueries.BodyCastHit | undefined;
      let limit = 1;
      for (const [sourceCollider, collider] of data.scene.colliders.byHandle) {
        if (collider.body !== body || collider.enabled === false) continue;
        const { origin, castOptions } = bodyQueries.bodyPartCastOptions(
          data.scene,
          body,
          parent,
          collider,
          options
        );
        const { box } = castMotion(data.scene, collider.shape, origin, displacement, castOptions);
        const hit = queries.scanShapes(
          around(box),
          collider.shape,
          origin,
          displacement,
          castOptions,
          undefined,
          limit
        );
        if (!hit) continue;
        if (
          !best ||
          hit.fraction < best.fraction ||
          (hit.fraction === best.fraction &&
            (hit.collider < best.collider ||
              (hit.collider === best.collider && sourceCollider < best.sourceCollider)))
        ) {
          best = { ...hit, sourceCollider };
          limit = hit.fraction;
        }
      }
      return best;
    },
    castBodyAll(body, displacement, options: bodyQueries.BodyCastOptions = {}) {
      const parent = bodyQueries.resolveBodyPose(
        data.scene,
        body,
        options.position,
        options.rotation,
        options.frame
      );
      readWorldVector(data.scene, 'displacement', displacement);
      const hits: bodyQueries.BodyCastHit[] = [];
      for (const [sourceCollider, collider] of data.scene.colliders.byHandle) {
        if (collider.body !== body || collider.enabled === false) continue;
        const { origin, castOptions } = bodyQueries.bodyPartCastOptions(
          data.scene,
          body,
          parent,
          collider,
          options
        );
        const { box } = castMotion(data.scene, collider.shape, origin, displacement, castOptions);
        queries.scanShapes(
          around(box),
          collider.shape,
          origin,
          displacement,
          castOptions,
          (hit) => {
            hits.push({ ...hit, sourceCollider });
            return 1;
          }
        );
      }
      return hits.sort(
        (a, b) =>
          a.fraction - b.fraction || a.collider - b.collider || a.sourceCollider - b.sourceCollider
      );
    },
    raycastBody(body, origin, direction, maxDistance, options) {
      return bodyQueries.raycastBody(data.scene, body, origin, direction, maxDistance, options);
    },
    shapeCastBody(body, shape, origin, displacement, options) {
      return bodyQueries.shapeCastBody(data.scene, body, shape, origin, displacement, options);
    },
    projectPointOnBody(body, point, options) {
      return bodyQueries.projectPointOnBody(data.scene, body, point, options);
    },
    collideMoverBody(body, shape, origin, options) {
      return bodyQueries.collideMoverBody(data.scene, body, shape, origin, options);
    },
    visitOverlaps(shape, position, visitor, rotation, filter) {
      const box = bounds(data.scene, shape, position, rotation);
      return queries.visitOverlaps(around(box), shape, position, visitor, rotation, filter);
    },
    collideMover(shape, origin, options = {}) {
      const box = bounds(data.scene, shape, origin, options.rotation, COLLISION_DEFAULTS.tolerance);
      return queries.collideMover(around(box), shape, origin, options);
    },
    castMover(shape, origin, translation, options = {}) {
      const { box } = castMotion(data.scene, shape, origin, translation, {
        ...options,
        linearSlop: options.linearSlop ?? moverSlop,
      });
      return queries.castMover(around(box), shape, origin, translation, options);
    },
    shapeCast(shape, origin, displacement, options = {}) {
      const { box } = castMotion(data.scene, shape, origin, displacement, options);
      return queries.shapeCast(around(box), shape, origin, displacement, options);
    },
    shapeCastAll(shape, origin, displacement, options = {}) {
      const { box } = castMotion(data.scene, shape, origin, displacement, options);
      return queries.shapeCastAll(around(box), shape, origin, displacement, options);
    },
    visitShapeHits(shape, origin, displacement, visitor, options = {}) {
      const { box } = castMotion(data.scene, shape, origin, displacement, options);
      return queries.visitShapeHits(around(box), shape, origin, displacement, visitor, options);
    },
  };
  return { index: Object.freeze(index), scene: () => data.scene };
}
