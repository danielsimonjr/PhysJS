/**
 * Scene queries: `raycast`, `overlap` and `pointQuery`. Each tests the
 * colliders whose bounding boxes pass, in handle order, through the same
 * kernels and narrowphase as `findContacts`.
 */

import type {
  BodyHandle,
  ColliderHandle,
  ColliderRecord,
  NumericInput,
  RayHit,
  ShapeDescriptor,
  World,
} from '@danielsimonjr/physjs-core';
import { checkRayOptions, normalizeRay, rayOnPose, type SurfaceRayOptions } from './local-ray';
export type { SurfaceRayOptions, SurfaceRayHit } from './local-ray';
import { boundaryProjection, type SurfaceProjection, type ShapeFeature } from './projection';
import { BODY_FIELDS, COLLISION_DEFAULTS } from '@danielsimonjr/physjs-core';
import { readWorldRotation, readWorldVector } from '../world/planar';
import { readValue } from '../world/validate';
import { aabbOverlap, colliderAabb, poseAabb } from './broadphase';
import { colliderProxy } from './contacts';
import { halfSpaceBounds, isHalfSpace, planeAt, sharedSpace, touchesPlane } from './half-space';
import { kernelOf } from './shape-kernels';
import { proximity, manifoldPoints } from './narrowphase';
import {
  bodyPose,
  colliderPose,
  composeColliderPose,
  directionToLocal,
  directionToWorld,
  makePose,
} from './pose';
import { pointProxy, shapeProxy, type Proxy } from './proxy';
import { copyShape, requireWorldShape } from '../world/colliders';
import { validateShape } from './shapes';
import { contactFaces, acceptSurfaceContact } from './surface-contact';
import { hasVoxelLinks } from './voxel-contact';
import { acceptChainContact, acceptChainRay } from './chain';
import { acceptTriangleRay, resolveTriangleContact, type TriangleEdgePass } from './triangle-edges';
import { sweep } from './sweep';
import { rigidMotion, castMotion, rigidSweep } from './rigid-sweep';
import { sweepTarget } from './sweep-target';
import { add, cross, scale, length, neg, sub, unit } from './vector';
import { moverSlop, type CollisionPlane } from './planes';
import {
  isFiniteAabb,
  mergeSortedHandles,
  queryTreeMask,
  syncQueryBvh,
  useLinearQuery,
  type LiveQueryBvh,
} from './query-bvh';

import { boxFacePatch } from './character-box';

export type { ShapeFeature, SurfaceProjection } from './projection';

import { candidates, passesFilter, prepareFilter, type QueryFilter } from './query-filter';
export type { QueryFilter } from './query-filter';

interface NeighbourCache {
  readonly byBody: Map<BodyHandle, ReadonlyMap<ColliderHandle, ColliderRecord>>;
  full?: ReadonlyMap<ColliderHandle, ColliderRecord>;
  readonly pass: TriangleEdgePass;
}

// A filtered-out neighbour must not obscure an otherwise exposed face.
// Resolve lazily so queries that never touch compounds or linked voxels avoid full-world scans.
function resolveNeighbours(
  world: World,
  bvh: LiveQueryBvh | undefined,
  c: ColliderRecord,
  options: QueryFilter,
  flags: number,
  cache: NeighbourCache
): ReadonlyMap<ColliderHandle, ColliderRecord> | undefined {
  const hasNarrowFilter = Boolean(
    options.flags || options.predicate || options.types || options.excludeCollider !== undefined
  );
  if (!hasNarrowFilter && options.excludeBody === undefined) return undefined;
  const voxelLinked = hasVoxelLinks(world, c);
  if (!c.fixInternalEdges && !voxelLinked) return undefined;
  if (!voxelLinked) {
    if (!hasNarrowFilter) return undefined;
    if (bvh) {
      let map = cache.byBody.get(c.body);
      if (!map) {
        const filtered = new Map<ColliderHandle, ColliderRecord>();
        const owned = bvh.byBody.get(c.body);
        if (owned) {
          for (const h of owned) {
            const rec = world.colliders.byHandle.get(h);
            if (rec && passesFilter(world, h, rec, options, flags)) filtered.set(h, rec);
          }
        }
        cache.byBody.set(c.body, filtered);
        map = filtered;
      }
      return map;
    }
  }
  return (cache.full ??= new Map(candidates(world, options)));
}

const triple = (v: readonly number[]): [number, number, number] => [v[0]!, v[1]!, v[2]!];

/** The ray's entry distance into a box, or `undefined` when it misses within `limit`. */
function rayAabb(
  origin: number[],
  direction: number[],
  box: ReturnType<typeof colliderAabb>,
  limit: number
) {
  let enter = 0;
  let exit = limit;
  for (let k = 0; k < 3; k++) {
    const d = direction[k]!;
    if (d === 0) {
      if (origin[k]! < box.min[k]! || origin[k]! > box.max[k]!) return undefined;
      continue;
    }
    const lo = (box.min[k]! - origin[k]!) / d;
    const hi = (box.max[k]! - origin[k]!) / d;
    enter = Math.max(enter, Math.min(lo, hi));
    exit = Math.min(exit, Math.max(lo, hi));
  }
  return enter <= exit ? enter : undefined;
}

/** Ray filters and rules for rays that start inside a shape. */
export interface RayOptions extends QueryFilter, SurfaceRayOptions {
  /** Skip distance-zero hits. Positive exit distances from solid:false are retained. */
  readonly skipInitial?: boolean;
}

/** Scene ray result. By default strict solid interiors have no feature. */
export interface SceneRayHit extends RayHit {
  readonly feature?: ShapeFeature;
  readonly localPoint?: readonly [number, number, number];
}

/**
 * The nearest collider hit by the ray from `origin` along `direction`, within
 * `maxDistance` metres, or `undefined`. A ray starting inside a collider hits
 * it at distance 0 with the normal `-direction` by default. Use `solid:false`
 * to find the exit with a normal facing the ray origin.
 *
 * ```ts
 * raycast(world, [0, 10, 0], [0, -1, 0]); // { collider, body, distance: 8.5, point, normal: [0, 1, 0] }
 * ```
 */
export function raycast(
  world: World,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance = Infinity,
  filter?: RayOptions
): SceneRayHit | undefined {
  checkRayOptions(filter);
  checkSkipInitial(filter?.skipInitial);
  const o = readWorldVector(world, 'origin', origin);
  const { direction: d } = normalizeRay(readWorldVector(world, 'direction', direction));
  readValue('maxDistance', maxDistance, {
    components: 1,
    scalar: true,
    rule: 'positiveOrInfinite',
  });
  const flt = filter ?? {};
  const flags = prepareFilter(flt);
  let best: SceneRayHit | undefined;
  let limit = maxDistance;
  function testCollider(handle: ColliderHandle, collider: ColliderRecord) {
    if (!passesFilter(world, handle, collider, flt, flags)) return;
    const result = rayOnPose(collider.shape, colliderPose(world, collider), o, d, limit, filter);
    if (
      !result ||
      (filter?.skipInitial && result.hit.distance === 0) ||
      !acceptChainRay(collider, result.localNormal) ||
      !acceptTriangleRay(collider, result.localNormal)
    )
      return;
    const { distance } = result.hit;
    if (
      !best ||
      distance < best.distance ||
      (distance === best.distance && handle < best.collider)
    ) {
      best = { collider: handle, body: collider.body, ...result.hit };
      limit = distance;
    }
  }
  if (useLinearQuery(world)) {
    for (const [handle, collider] of world.colliders.byHandle) {
      if (!passesFilter(world, handle, collider, flt, flags)) continue;
      if (!rayColliderBounds(world, collider, o, d, limit)) continue;
      const result = rayOnPose(collider.shape, colliderPose(world, collider), o, d, limit, filter);
      if (
        !result ||
        (filter?.skipInitial && result.hit.distance === 0) ||
        !acceptChainRay(collider, result.localNormal) ||
        !acceptTriangleRay(collider, result.localNormal)
      )
        continue;
      const { distance } = result.hit;
      if (
        !best ||
        distance < best.distance ||
        (distance === best.distance && handle < best.collider)
      ) {
        best = { collider: handle, body: collider.body, ...result.hit };
        limit = distance;
      }
    }
    return best;
  }
  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  for (const handle of bvh.planes) {
    const collider = byHandle.get(handle)!;
    if (rayAabb(o, d, colliderAabb(world, collider), limit) === undefined) continue;
    testCollider(handle, collider);
  }
  for (const handle of bvh.raySegments) testCollider(handle, byHandle.get(handle)!);
  bvh.tree.visitRay(
    o,
    d,
    limit,
    (handle) => {
      if (!bvh.raySegments.has(handle)) testCollider(handle, byHandle.get(handle)!);
      return limit;
    },
    queryTreeMask(filter)
  );
  return best;
}

/** All ray intersections sorted by distance then collider handle. */
export function raycastAll(
  world: World,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance = Infinity,
  filter?: RayOptions
): SceneRayHit[] {
  const hits: SceneRayHit[] = [];
  scanRay(world, origin, direction, maxDistance, filter, (hit) => {
    hits.push(hit);
    return 1;
  });
  return hits.sort((a, b) => a.distance - b.distance || a.collider - b.collider);
}

/** A hit on a finite segment, including its parameter along the original translation. */
export interface RayCastHit extends SceneRayHit {
  readonly fraction: number;
}

/** Callback counts and the final clipping fraction of a finite cast. */
export interface CastVisit {
  /** Number of callbacks, including ignored hits. */
  readonly visited: number;
  /** Number of callbacks that did not return -1, including a terminating hit. */
  readonly accepted: number;
  /** Remaining upper bound in original time, zero after explicit termination. */
  readonly maxFraction: number;
  readonly stopped: boolean;
}

function castVisitor<T>(visitor: (hit: T) => number) {
  if (typeof visitor !== 'function') throw new TypeError('visitor must be a function');
  const stats = { visited: 0, accepted: 0, maxFraction: 1, stopped: false };
  function emit(hit: T) {
    const response = visitor(hit);
    stats.visited++;
    if (response === -1) return 1;
    if (!Number.isFinite(response) || response < 0 || response > 1)
      throw new RangeError('visitor must return -1 or a fraction in [0, 1]');
    stats.accepted++;
    stats.stopped = response === 0;
    stats.maxFraction = Math.min(stats.maxFraction, response);
    return response;
  }
  return { stats, emit };
}

function checkSkipInitial(skip?: boolean) {
  if (skip !== undefined && typeof skip !== 'boolean')
    throw new TypeError('skipInitial must be boolean');
}

function rayColliderBounds(
  world: World,
  collider: ColliderRecord,
  origin: number[],
  direction: number[],
  limit: number
) {
  // The 3-D segment kernel uses a ray-dependent tolerance. A fixed box can
  // reject valid hits. Use the kernel directly for these ray candidates.
  return (
    collider.shape.type === 'segment' ||
    rayAabb(origin, direction, colliderAabb(world, collider), limit) !== undefined
  );
}

/**
 * Visit finite ray hits in collider order. Return -1 to ignore, 0 to stop, 1
 * to continue, or a positive fraction to shorten the remaining search.
 * Fractions always refer to the full translation. Keep the scene fixed during the query.
 */
export function visitRayHits(
  world: World,
  origin: NumericInput,
  translation: NumericInput,
  visitor: (hit: RayCastHit) => number,
  filter?: RayOptions
): CastVisit {
  const { stats, emit } = castVisitor(visitor);
  scanRay(world, origin, translation, undefined, filter, (hit, span) =>
    emit({ ...hit, fraction: hit.distance / span })
  );
  return stats;
}

// An omitted distance uses the input vector itself as the segment.
function scanRay(
  world: World,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance: number | undefined,
  filter: RayOptions | undefined,
  emit: (hit: SceneRayHit, span: number) => number
) {
  checkRayOptions(filter);
  checkSkipInitial(filter?.skipInitial);
  const o = readWorldVector(world, 'origin', origin);
  const { direction: d, speed } = normalizeRay(readWorldVector(world, 'direction', direction));
  const span = maxDistance === undefined ? speed : maxDistance;
  readValue('maxDistance', span, {
    components: 1,
    scalar: true,
    rule: 'positiveOrInfinite',
  });
  let limit = span;
  const flt = filter ?? {};
  const flags = prepareFilter(flt);
  if (useLinearQuery(world)) {
    for (const [handle, collider] of candidates(world, flt)) {
      if (!rayColliderBounds(world, collider, o, d, limit)) continue;
      const result = rayOnPose(collider.shape, colliderPose(world, collider), o, d, limit, filter);
      if (
        !result ||
        (filter?.skipInitial && result.hit.distance === 0) ||
        !acceptChainRay(collider, result.localNormal) ||
        !acceptTriangleRay(collider, result.localNormal)
      )
        continue;
      const clip = emit({ collider: handle, body: collider.body, ...result.hit }, span);
      if (clip === 0) break;
      if (clip < 1)
        limit = Math.min(
          limit,
          clip === result.hit.distance / span ? result.hit.distance : clip * span
        );
    }
    return;
  }
  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  const treeHits = bvh.tree.queryRay(o, d, span, queryTreeMask(filter));
  const handles = bvh.raySegments.size
    ? mergeSortedHandles(
        mergeSortedHandles(
          treeHits.filter((handle) => !bvh.raySegments.has(handle)),
          bvh.planes
        ),
        [...bvh.raySegments].sort((a, b) => a - b)
      )
    : mergeSortedHandles(treeHits, bvh.planes);
  for (const handle of handles) {
    const collider = byHandle.get(handle)!;
    if (!passesFilter(world, handle, collider, flt, flags)) continue;
    if (!rayColliderBounds(world, collider, o, d, limit)) continue;
    const result = rayOnPose(collider.shape, colliderPose(world, collider), o, d, limit, filter);
    if (
      !result ||
      (filter?.skipInitial && result.hit.distance === 0) ||
      !acceptChainRay(collider, result.localNormal) ||
      !acceptTriangleRay(collider, result.localNormal)
    )
      continue;
    const clip = emit({ collider: handle, body: collider.body, ...result.hit }, span);
    if (clip === 0) break;
    // Preserve exact ties when the callback returns the reported fraction.
    if (clip < 1)
      limit = Math.min(
        limit,
        clip === result.hit.distance / span ? result.hit.distance : clip * span
      );
  }
}

/** Continue with true or stop at the current hit with false. */
export type OverlapVisitor = (collider: ColliderHandle, body: BodyHandle) => boolean;

/** Number of hits visited and whether the callback terminated the query. */
export interface OverlapVisit {
  readonly visited: number;
  readonly stopped: boolean;
}

type Matches = Iterable<readonly [ColliderHandle, ColliderRecord]>;

function collect(matches: Matches) {
  return Array.from(matches, ([handle]) => handle).sort((a, b) => a - b);
}

function visit(matches: Matches, visitor: OverlapVisitor): OverlapVisit {
  if (typeof visitor !== 'function') throw new TypeError('visitor must be a function');
  let visited = 0;
  for (const [handle, collider] of matches) {
    const more = visitor(handle, collider.body);
    if (typeof more !== 'boolean') throw new TypeError('overlap visitor must return a boolean');
    visited++;
    if (!more) return { visited, stopped: true };
  }
  return { visited, stopped: false };
}

/** Yield exact matches lazily so a visitor can end the search after the first hit. */
function* touching(
  world: World,
  probe: Proxy,
  box: ReturnType<typeof colliderAabb>,
  filter?: QueryFilter
) {
  const flt = filter ?? {};
  const flags = prepareFilter(flt);
  if (useLinearQuery(world) || !isFiniteAabb(box)) {
    for (const entry of candidates(world, flt)) {
      const collider = entry[1];
      if (!aabbOverlap(colliderAabb(world, collider), box)) continue;
      const target = colliderProxy(world, collider);
      if (probe.halfSpace && target.halfSpace) {
        if (sharedSpace(probe.center, probe.halfSpace, target.center, target.halfSpace))
          yield entry;
        continue;
      }
      const near = proximity(probe, target);
      if (
        near.separation <= 0 &&
        ((probe.core === 'point' && probe.radius === 0) ||
          (acceptChainContact(collider, target, near, false) &&
            (!collider.oneSided ||
              collider.shape.type !== 'triangle' ||
              resolveTriangleContact(collider, target, near, false, false).action === 'accept')))
      )
        yield entry;
    }
    return;
  }
  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  const handles = mergeSortedHandles(bvh.tree.query(box, queryTreeMask(filter)), bvh.planes);
  for (const handle of handles) {
    const collider = byHandle.get(handle)!;
    if (!passesFilter(world, handle, collider, flt, flags)) continue;
    if (isHalfSpace(collider.shape) && !aabbOverlap(colliderAabb(world, collider), box)) continue;
    const target = colliderProxy(world, collider);
    if (probe.halfSpace && target.halfSpace) {
      if (sharedSpace(probe.center, probe.halfSpace, target.center, target.halfSpace))
        yield [handle, collider] as const;
      continue;
    }
    const near = proximity(probe, target);
    if (
      near.separation <= 0 &&
      ((probe.core === 'point' && probe.radius === 0) ||
        (acceptChainContact(collider, target, near, false) &&
          (!collider.oneSided ||
            collider.shape.type !== 'triangle' ||
            resolveTriangleContact(collider, target, near, false, false).action === 'accept')))
    )
      yield [handle, collider] as const;
  }
}

function placedShape(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  rotation?: NumericInput,
  margin = 0
) {
  validateShape(shape);
  requireWorldShape(world, shape);
  const local = copyShape(shape);
  const pose = makePose(
    readWorldVector(world, 'position', position),
    rotation === undefined
      ? [...BODY_FIELDS.rotation.initial]
      : readWorldRotation(world, 'rotation', rotation)
  );
  const box = isHalfSpace(local)
    ? halfSpaceBounds(local, pose, margin)
    : poseAabb(pose, kernelOf(local).halfExtents(local), margin);
  return { probe: shapeProxy(local, pose), box, pose, local };
}

/**
 * Colliders that overlap or touch `shape` placed at `position` with `rotation`
 * (a `[w, x, y, z]` quaternion, normalized), in handle order.
 *
 * ```ts
 * overlap(world, { type: 'sphere', radius: 1 }, [0, 0, 0]); // [handles...]
 * ```
 */
export function overlap(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  rotation?: NumericInput,
  filter?: QueryFilter
): ColliderHandle[] {
  const { probe, box } = placedShape(world, shape, position, rotation);
  return collect(touching(world, probe, box, filter));
}

/** Visit exact shape overlaps in collider order until the visitor returns false. */
export function visitOverlaps(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  visitor: OverlapVisitor,
  rotation?: NumericInput,
  filter?: QueryFilter
): OverlapVisit {
  const { probe, box } = placedShape(world, shape, position, rotation);
  return visit(touching(world, probe, box, filter), visitor);
}

/** Optional hypothetical body transform and filter for `overlapBody`. */
export interface BodyOverlapOptions extends QueryFilter {
  /** Hypothetical world position to test the body at (defaults to the body's current position). */
  readonly position?: NumericInput;
  /** Hypothetical world orientation to test the body at (defaults to the body's current rotation). */
  readonly rotation?: NumericInput;
}

/**
 * Colliders overlapping any enabled collider attached to `body`, tested at its
 * current pose or an optional hypothetical `position` / `rotation`, in handle
 * order. Never mutates or wakes `body` and always excludes `body`'s own shapes.
 */
export function overlapBody(
  world: World,
  body: BodyHandle,
  options: BodyOverlapOptions = {}
): ColliderHandle[] {
  const current = bodyPose(world, body);
  const parent =
    options.position === undefined && options.rotation === undefined
      ? current
      : makePose(
          options.position === undefined
            ? current.position
            : readWorldVector(world, 'position', options.position),
          options.rotation === undefined
            ? current.rotation
            : readWorldRotation(world, 'rotation', options.rotation)
        );
  const userPredicate = options.predicate;
  const filter: QueryFilter = {
    ...options,
    predicate: (handle, record) =>
      record.body !== body && (userPredicate === undefined || userPredicate(handle, record)),
  };
  const hits = new Set<ColliderHandle>();
  for (const [, collider] of world.colliders.byHandle) {
    if (collider.body !== body || collider.enabled === false) continue;
    const pose = composeColliderPose(parent, collider);
    const box = isHalfSpace(collider.shape)
      ? halfSpaceBounds(collider.shape, pose, 0)
      : poseAabb(pose, kernelOf(collider.shape).halfExtents(collider.shape), 0);
    const probe = shapeProxy(collider.shape, pose);
    for (const [handle] of touching(world, probe, box, filter)) hits.add(handle);
  }
  return Array.from(hits).sort((a, b) => a - b);
}

/** Initial orientation and query settings for a moving shape. */
export interface MoverOptions extends QueryFilter {
  /** Initial mover orientation. An angle in 2D or a wxyz quaternion in 3D. */
  readonly rotation?: NumericInput;
}

/** Collision plane with the body and collider that constrain motion. */
export interface MoverPlane extends CollisionPlane {
  readonly body: BodyHandle;
  readonly collider: ColliderHandle;
  readonly normal: number[];
  /** Obstacle core witness relative to the query origin, along world axes. */
  readonly point: number[];
}

function* moverContacts(
  world: World,
  probe: Proxy,
  box: ReturnType<typeof colliderAabb>,
  options: MoverOptions,
  margin: number
) {
  const flags = prepareFilter(options);
  const neighbours: NeighbourCache = { byBody: new Map(), pass: new Set() };
  if (useLinearQuery(world) || !isFiniteAabb(box)) {
    for (const [collider, c] of candidates(world, options)) {
      if (!aabbOverlap(box, colliderAabb(world, c))) continue;
      const target = colliderProxy(world, c);
      const near = proximity(probe, target);
      if (
        near.separation > margin ||
        !acceptSurfaceContact(
          contactFaces(
            world,
            c,
            undefined,
            undefined,
            resolveNeighbours(world, undefined, c, options, flags, neighbours),
            neighbours.pass
          ),
          target,
          near,
          false
        )
      )
        continue;
      yield { collider, c, target, near };
    }
    return;
  }
  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  const handles = mergeSortedHandles(bvh.tree.query(box, queryTreeMask(options)), bvh.planes);
  for (const collider of handles) {
    const c = byHandle.get(collider)!;
    if (!passesFilter(world, collider, c, options, flags)) continue;
    if (isHalfSpace(c.shape) && !aabbOverlap(box, colliderAabb(world, c))) continue;
    const target = colliderProxy(world, c);
    const near = proximity(probe, target);
    if (
      near.separation > margin ||
      !acceptSurfaceContact(
        contactFaces(
          world,
          c,
          undefined,
          undefined,
          resolveNeighbours(world, bvh, c, options, flags, neighbours),
          neighbours.pass
        ),
        target,
        near,
        false
      )
    )
      continue;
    yield { collider, c, target, near };
  }
}

/**
 * Distance and obstacle witness for each nearby support. Keep the signed gap and
 * physical point here, including when a character's core is inside a collider.
 */
export function characterContacts(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  options: MoverOptions,
  margin: number
) {
  const { probe, box } = placedShape(world, shape, position, options.rotation, margin);
  if (probe.halfSpace) throw new RangeError('expected a finite character shape');
  const out = [];
  for (const { collider, c, near } of moverContacts(world, probe, box, options, margin)) {
    const normal = neg(near.normal);
    if (world.dims === 2) normal[2] = 0;
    const axis = unit(normal, COLLISION_DEFAULTS.tolerance);
    if (axis)
      out.push({
        collider,
        body: c.body,
        normal: axis,
        gap: near.separation,
        point: near.pointB.slice(0, world.dims),
      });
  }
  return out.sort((a, b) => a.collider - b.collider);
}

/**
 * Gather all contact witnesses on nearby obstacles for a translating convex mover.
 * Normals point toward the obstacle. Each point is in the world's coordinates.
 */
export function characterContactPatches(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  options: MoverOptions,
  margin: number
) {
  if (!Number.isFinite(margin) || margin < 0) throw new RangeError('invalid character margin');
  const {
    probe,
    box,
    pose,
    local: mover,
  } = placedShape(world, shape, position, options.rotation, margin);
  if (probe.halfSpace) throw new RangeError('expected a finite character shape');
  const out = [];
  for (const { collider, c, target, near } of moverContacts(world, probe, box, options, margin)) {
    const n = Array.from(near.normal);
    if (world.dims === 2) n[2] = 0;
    const normal = unit(n, COLLISION_DEFAULTS.tolerance);
    if (!normal) continue;
    if (mover.type === 'box' && c.shape.type === 'box' && target.pose) {
      const ordered = boxFacePatch(
        pose,
        mover.halfExtents,
        target.pose,
        c.shape.halfExtents,
        normal,
        margin
      );
      if (ordered) {
        out.push({ body: c.body, collider, normal, contacts: ordered });
        continue;
      }
    }
    const contacts = manifoldPoints(probe, target, near, margin).map(({ position, depth }) => ({
      point: sub(position, scale(normal, depth / 2)).slice(0, world.dims),
      gap: -depth,
    }));
    // A face is traversed in its local plane so changing the scene orientation
    // does not change which corner first accelerates the obstacle.
    if (contacts.length > 1 && (mover.type === 'rectangle' || mover.type === 'box')) {
      const local = directionToLocal(pose, normal);
      const k = local.reduce((best, x, j) => (Math.abs(x) > Math.abs(local[best]!) ? j : best), 0);
      // In 2D follow the oriented edge. A spatial box uses the same corner
      // enumeration for opposite faces in its YZ, XZ and YX coordinate planes.
      const a = k === 1 ? 0 : 1,
        b = k === 2 ? 0 : 2;
      function rank(point: number[]) {
        const d = directionToLocal(
          pose,
          sub(world.dims === 2 ? [...point, 0] : point, pose.position)
        );
        if (world.dims === 2) return d[a]! * (k === 0 ? 1 : -1) * Math.sign(local[k]!);
        return Math.atan2(d[b]!, d[a]!);
      }
      contacts.sort((u, v) => {
        const x = rank(u.point),
          y = rank(v.point);
        if (world.dims === 2) return x - y;
        return (x < 0 ? x + 2 * Math.PI : x) - (y < 0 ? y + 2 * Math.PI : y);
      });
    }
    out.push({ body: c.body, collider, normal, contacts });
  }
  return out.sort((a, b) => a.collider - b.collider);
}

/** When the cores intersect in 3D, pick a perpendicular in the target's
 * frame. A point mover has no axis and falls back to local +Y. */
function radialNormal(probe: Proxy, target: Proxy) {
  const [bottom, top] = probe.ends!;
  const pose = target.pose!;
  const axis = unit(directionToLocal(pose, sub(top, bottom)), moverSlop);
  if (!axis) return directionToWorld(pose, [0, 1, 0]);
  const reference = Math.abs(axis[0]!) > 0.5 ? [0, 0, 1] : [1, 0, 0];
  return directionToWorld(pose, unit(cross(axis, reference))!);
}

/**
 * Gather current contact planes for a finite mover, sorted by collider
 * handle. The returned offsets constrain translations from the given
 * origin. As with overlap(), this query includes sensors unless excluded.
 */
export function collideMover(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  options: MoverOptions = {}
): MoverPlane[] {
  const { tolerance } = COLLISION_DEFAULTS;
  const { probe, box, pose } = placedShape(world, shape, origin, options.rotation, tolerance);
  if (probe.halfSpace) throw new RangeError('the mover must be a finite shape');
  const out: MoverPlane[] = [];
  for (const { collider, c, target, near } of moverContacts(
    world,
    probe,
    box,
    options,
    tolerance
  )) {
    let normal = neg(near.normal);
    let offset = Math.max(0, -near.separation);
    // Capsule movers use the gap between their axis and the obstacle core.
    // An embedded axis has no unique closest-point normal.
    if (probe.ends && probe.radius > 0 && !target.halfSpace) {
      if (world.dims === 3 && target.ends && near.coreGap < moverSlop) {
        normal = radialNormal(probe, target);
        offset = probe.radius + target.radius;
      } else if (near.coreGap <= tolerance) continue;
    }
    const core = add(near.pointB, scale(near.normal, target.radius));
    out.push({
      collider,
      body: c.body,
      normal: normal.slice(0, world.dims),
      offset,
      point: sub(core, pose.position).slice(0, world.dims),
    });
  }
  return out.sort((a, b) => a.collider - b.collider);
}

/** Colliders containing `point` (boundary included), in handle order. */
export function pointQuery(
  world: World,
  point: NumericInput,
  filter?: QueryFilter
): ColliderHandle[] {
  return collect(containing(world, point, filter));
}

/** Visit colliders containing a point, including boundaries, until the visitor returns false. */
export function visitPointHits(
  world: World,
  point: NumericInput,
  visitor: OverlapVisitor,
  filter?: QueryFilter
): OverlapVisit {
  return visit(containing(world, point, filter), visitor);
}

function containing(world: World, point: NumericInput, filter?: QueryFilter) {
  const p = readWorldVector(world, 'point', point);
  const at = triple(p);
  return touching(world, pointProxy(p), { min: at, max: at }, filter);
}

/** Broadphase query. May include false positives near rotated and curved shapes. */
export function queryAabb(
  world: World,
  min: NumericInput,
  max: NumericInput,
  filter?: QueryFilter
): ColliderHandle[] {
  return collect(inBounds(world, min, max, filter));
}

/** Visit broadphase matches in collider order until the visitor returns false. */
export function visitAabb(
  world: World,
  min: NumericInput,
  max: NumericInput,
  visitor: OverlapVisitor,
  filter?: QueryFilter
): OverlapVisit {
  return visit(inBounds(world, min, max, filter), visitor);
}

function* inBounds(world: World, min: NumericInput, max: NumericInput, filter?: QueryFilter) {
  const box = {
    min: triple(readWorldVector(world, 'min', min)),
    max: triple(readWorldVector(world, 'max', max)),
  };
  if (box.min.some((x, k) => x > box.max[k]!)) throw new RangeError('min must not exceed max');
  const flt = filter ?? {};
  const flags = prepareFilter(flt);
  if (useLinearQuery(world)) {
    for (const entry of candidates(world, flt)) {
      const c = entry[1];
      if (
        isHalfSpace(c.shape)
          ? touchesPlane(planeAt(c.shape, colliderPose(world, c)), box)
          : aabbOverlap(box, colliderAabb(world, c))
      )
        yield entry;
    }
    return;
  }
  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  const handles = mergeSortedHandles(bvh.tree.query(box, queryTreeMask(filter)), bvh.planes);
  for (const handle of handles) {
    const c = byHandle.get(handle)!;
    if (!passesFilter(world, handle, c, flt, flags)) continue;
    if (isHalfSpace(c.shape) && !touchesPlane(planeAt(c.shape, colliderPose(world, c)), box))
      continue;
    yield [handle, c] as const;
  }
}

/** Closest point returned by a projection. */
export interface PointProjection extends RayHit {
  readonly inside: boolean;
}

/** Point projection filter and treatment of interior points. */
export interface ProjectionOptions extends QueryFilter {
  /** False searches the boundary even when inside a solid. Defaults to true. */
  readonly solid?: boolean;
}

/** Nearest surface point and local feature on a scene collider. */
export interface FeatureProjection extends PointProjection, SurfaceProjection {}

/** Nearest boundary by absolute distance, with outward normal and signed depth. */
export function projectPointAndGetFeature(
  world: World,
  point: NumericInput,
  filter?: QueryFilter
): FeatureProjection | undefined {
  const p = readWorldVector(world, 'point', point);
  const flt = filter ?? {};
  const flags = prepareFilter(flt);
  let best: FeatureProjection | undefined;
  function consider(handle: ColliderHandle, c: ColliderRecord) {
    if (!passesFilter(world, handle, c, flt, flags)) return;
    const hit = boundaryProjection(c.shape, colliderPose(world, c), p);
    if (
      !best ||
      hit.distance < best.distance ||
      (hit.distance === best.distance && handle < best.collider)
    )
      best = { ...hit, collider: handle, body: c.body };
  }
  if (useLinearQuery(world)) {
    for (const [handle, c] of world.colliders.byHandle) consider(handle, c);
    return best;
  }
  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  for (const handle of bvh.planes) consider(handle, byHandle.get(handle)!);
  bvh.tree.visitNearest(
    p,
    (handle) => {
      consider(handle, byHandle.get(handle)!);
      return best ? best.distance : Infinity;
    },
    queryTreeMask(filter),
    COLLISION_DEFAULTS.tolerance
  );
  return best;
}

/** Closest point on the closed solid. Set solid:false to search the nearest surface. */
export function projectPoint(
  world: World,
  point: NumericInput,
  filter?: ProjectionOptions
): PointProjection | undefined {
  if (filter?.solid !== undefined && typeof filter.solid !== 'boolean')
    throw new TypeError('solid must be boolean');
  if (filter?.solid === false) return projectPointAndGetFeature(world, point, filter);
  const p = readWorldVector(world, 'point', point);
  const flt = filter ?? {};
  const flags = prepareFilter(flt);
  const probe = pointProxy(p);
  let best: PointProjection | undefined;
  function consider(handle: ColliderHandle, c: ColliderRecord) {
    if (!passesFilter(world, handle, c, flt, flags)) return;
    const near = proximity(probe, colliderProxy(world, c));
    const distance = Math.max(0, near.separation);
    if (
      best &&
      (distance > best.distance || (distance === best.distance && handle >= best.collider))
    )
      return;
    const inside = near.separation <= 0;
    best = {
      collider: handle,
      body: c.body,
      distance,
      inside,
      point: triple(inside ? p : near.pointB),
      normal: triple(inside ? [0, 0, 0] : neg(near.normal)),
    };
  }
  if (useLinearQuery(world)) {
    for (const [handle, c] of world.colliders.byHandle) consider(handle, c);
    return best;
  }
  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  for (const handle of bvh.planes) consider(handle, byHandle.get(handle)!);
  bvh.tree.visitNearest(
    p,
    (handle) => {
      consider(handle, byHandle.get(handle)!);
      return best ? best.distance : Infinity;
    },
    queryTreeMask(filter),
    COLLISION_DEFAULTS.tolerance
  );
  return best;
}

/** Collider hit by a shape query. */
export interface ShapeHit extends RayHit {
  /** Fraction of the supplied time interval, from 0 to 1. */
  readonly fraction: number;
  readonly initialOverlap: boolean;
}

/** Contact information from a swept shape query. */
export interface ShapeCastHit extends ShapeHit {
  /** Length travelled by the pivot up to impact, including any reversal. */
  readonly distance: number;
  /** World-space witness on the swept shape. The obstacle witness is point. */
  readonly shapePoint: readonly [number, number, number];
}

/** Controls for a shape cast. */
export interface CastOptions extends QueryFilter {
  /** Skip time-zero hits, including touches and penetrations. */
  readonly skipInitial?: boolean;
  /** Return an initial touch or penetration even when stationary or separating. Default true.
   * When false, overlap sampling can miss a separation and return within 1/64 of a
   * sweep interval. For relative translation the gap is at most acceleration * step^2 / 8.
   */
  readonly stopAtPenetration?: boolean;
  /** Prescribed offsets from the constant-rate path. Exclusive with tangents and endRotation. */
  readonly trajectory?: import('./prescribed-motion').MotionTrajectory;
  /** Optional Hermite pivot and rotation-vector derivatives over normalized time. */
  readonly tangents?: import('./cubic-motion').MotionTangents;
  /** Total world rotation in radians, [angle] in 2D or axis times angle in 3D. */
  readonly angularDisplacement?: NumericInput;
  /** Absolute final orientation for normalized linear interpolation. Exclusive with angularDisplacement. */
  readonly endRotation?: NumericInput;
  /** Box-style core clearance in metres, typically 0.005. Exclusive with skin. */
  readonly linearSlop?: number;
  /** Permit an extra slop of travel from initial contact in a translation with linearSlop. */
  readonly canEncroach?: boolean;
  /** World centre of rotation at the start. Defaults to the shape origin. */
  readonly pivot?: NumericInput;
  readonly rotation?: NumericInput;
  /** Stop this many metres before touching. */
  readonly skin?: number;
  /** Ignore initial touches when travelling away from or tangent to the surface. */
  readonly slide?: boolean;
}

/** Options for {@link castMover}. */
export interface MoverCastOptions extends MoverOptions {
  /** Linear slop used for conservative encroachment, metres. Defaults to 0.005 m. */
  readonly linearSlop?: number;
  /** Whether the mover may encroach within `linearSlop`. Defaults to true in 2D or for rounded/curved 3D movers. */
  readonly canEncroach?: boolean;
  /** Maximum fraction in (0, 1] along `translation`. Defaults to 1. */
  readonly maxFraction?: number;
}

/** Result of {@link castMover}. On a miss, `fraction` equals `maxFraction` and `hit` is omitted. */
export interface MoverCastResult {
  /** Earliest blocking travel fraction in `[0, maxFraction]`. */
  readonly fraction: number;
  /** Earliest blocking hit, if any. */
  readonly hit?: ShapeCastHit;
}

/**
 * Cast a finite mover along `translation` with Box2D/Box3D mover slop and
 * sliding initial-contact semantics. Ignores sensors unless `excludeSensors: false`.
 * Returns `{ fraction: maxFraction }` when unobstructed.
 */
export function castMover(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  translation: NumericInput,
  options: MoverCastOptions = {}
): MoverCastResult {
  validateShape(shape);
  requireWorldShape(world, shape);
  if (isHalfSpace(shape)) throw new RangeError('the mover must be a finite shape');
  const maxFraction = options.maxFraction ?? 1;
  if (!Number.isFinite(maxFraction) || maxFraction <= 0 || maxFraction > 1)
    throw new RangeError('maxFraction must lie in (0, 1]');
  const local = copyShape(shape);
  const linearSlop = options.linearSlop ?? moverSlop;
  const canEncroach =
    options.canEncroach ??
    (world.dims === 2 ||
      shapeProxy(local, makePose([0, 0, 0], BODY_FIELDS.rotation.initial)).radius > 0);
  const castOptions: CastOptions = {
    ...options,
    excludeSensors: options.excludeSensors ?? true,
    linearSlop,
    canEncroach,
    slide: true,
  };
  const hit = scanShapes(world, local, origin, translation, castOptions, undefined, maxFraction);
  return hit ? { fraction: hit.fraction, hit } : { fraction: maxFraction };
}

/** Conservative advancement using the current separating plane as a lower bound on travel. */
export function shapeCast(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  displacement: NumericInput,
  options: CastOptions = {}
): ShapeCastHit | undefined {
  return scanShapes(world, shape, origin, displacement, options);
}

/** First hit per collider, sorted by time fraction then collider handle. */
export function shapeCastAll(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  displacement: NumericInput,
  options: CastOptions = {}
): ShapeCastHit[] {
  const hits: ShapeCastHit[] = [];
  scanShapes(world, shape, origin, displacement, options, (hit) => {
    hits.push(hit);
    return 1;
  });
  return hits.sort((a, b) => a.fraction - b.fraction || a.collider - b.collider);
}

/**
 * Visit each collider's first swept hit, in collider order. The callback has
 * the same clipping rules as visitRayHits, including for non-linear motion.
 * Keep the scene fixed during the query.
 */
export function visitShapeHits(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  displacement: NumericInput,
  visitor: (hit: ShapeCastHit) => number,
  options: CastOptions = {}
): CastVisit {
  const { stats, emit } = castVisitor(visitor);
  scanShapes(world, shape, origin, displacement, options, emit);
  return stats;
}

/** Find the closest scene cast hit or pass hits to a visitor. */
export function scanShapes(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  displacement: NumericInput,
  options: CastOptions,
  emit?: (hit: ShapeCastHit) => number,
  maxFraction = 1
) {
  checkSkipInitial(options.skipInitial);
  if (options.stopAtPenetration !== undefined && typeof options.stopAtPenetration !== 'boolean')
    throw new TypeError('stopAtPenetration must be boolean');
  const ignoreSeparating = Boolean(options.slide || options.stopAtPenetration === false);
  const { motion, box, skin } = castMotion(world, shape, origin, displacement, options);
  const nonlinear =
    !!motion.angle || options.tangents !== undefined || options.trajectory !== undefined;
  const { shape: local, pose, move: v } = motion;
  const slop = options.linearSlop;
  const cast =
    slop === undefined ? undefined : { linearSlop: slop, canEncroach: !!options.canEncroach };
  const { tolerance } = COLLISION_DEFAULTS;
  const flags = prepareFilter(options);
  let best: ShapeCastHit | undefined;
  let limit = maxFraction;
  const neighbours: NeighbourCache = { byBody: new Map(), pass: new Set() };
  let stopped = false;

  function testCandidate(handle: ColliderHandle, c: ColliderRecord, bvh: LiveQueryBvh | undefined) {
    if (isHalfSpace(local) && isHalfSpace(c.shape))
      throw new RangeError('cannot cast one half-space against another');
    if (isHalfSpace(c.shape) && !aabbOverlap(box, colliderAabb(world, c))) return;
    const target = slop === undefined ? skin : sweepTarget(local, c.shape, slop);
    const hit = nonlinear
      ? rigidSweep(
          motion,
          rigidMotion(c.shape, colliderPose(world, c), [0, 0, 0]),
          target,
          limit,
          ignoreSeparating,
          slop === undefined ? undefined : slop * 0.25
        )
      : sweep(local, pose, v, colliderProxy(world, c), target, limit, undefined, cast);
    if (!hit) return;
    if (
      options.slide
        ? !acceptSurfaceContact(
            contactFaces(
              world,
              c,
              undefined,
              undefined,
              resolveNeighbours(world, bvh, c, options, flags, neighbours),
              neighbours.pass
            ),
            hit.proxyB,
            hit.near,
            false
          )
        : !acceptChainContact(c, hit.proxyB, hit.near, false) ||
          (c.oneSided &&
            c.shape.type === 'triangle' &&
            resolveTriangleContact(c, hit.proxyB, hit.near, false, false).action !== 'accept')
    )
      return;
    const { near, fraction, closing } = hit;
    if (
      fraction === 0 &&
      (options.skipInitial || (!nonlinear && ignoreSeparating && closing <= tolerance))
    )
      return;
    if (best && fraction === best.fraction && handle > best.collider) return;
    const normal = neg(near.normal);
    const point = [...near.pointB];
    if (world.dims === 2) {
      normal[2] = 0;
      point[2] = 0;
    }
    const result: ShapeCastHit = {
      body: c.body,
      collider: handle,
      point: triple(point),
      shapePoint: [near.pointA[0]!, near.pointA[1]!, world.dims === 2 ? 0 : near.pointA[2]!],
      normal: triple(unit(normal) ?? normal),
      initialOverlap: fraction === 0 && near.separation < 0,
      fraction,
      distance: motion.curve?.distance?.(fraction) ?? fraction * length(v),
    };
    if (emit) {
      const clip = emit(result);
      if (clip === 0) {
        stopped = true;
        return;
      }
      limit = Math.min(limit, clip);
    } else {
      best = result;
      limit = fraction;
    }
  }

  if (useLinearQuery(world) || !isFiniteAabb(box)) {
    for (const [handle, c] of candidates(world, options)) {
      if (isHalfSpace(local) && isHalfSpace(c.shape))
        throw new RangeError('cannot cast one half-space against another');
      if (!aabbOverlap(box, colliderAabb(world, c))) continue;
      testCandidate(handle, c, undefined);
      if (stopped) break;
    }
    return best;
  }

  const bvh = syncQueryBvh(world);
  const { byHandle } = world.colliders;
  const mask = queryTreeMask(options);

  // For single-hit linear casts, traverse dynamic-tree cast hits in fraction order with early out.
  if (!emit && !nonlinear && !isHalfSpace(local)) {
    for (const handle of bvh.planes) {
      const c = byHandle.get(handle)!;
      if (!passesFilter(world, handle, c, options, flags)) continue;
      testCandidate(handle, c, bvh);
    }
    const pad = skin + 1e-6 + (slop === undefined ? 0 : slop * 1.25);
    const startBox = poseAabb(pose, kernelOf(local).halfExtents(local), pad);
    for (const treeHit of bvh.tree.cast(startBox, v, mask)) {
      if (treeHit.fraction > limit + 1e-9) break;
      const c = byHandle.get(treeHit.id)!;
      if (!passesFilter(world, treeHit.id, c, options, flags)) continue;
      testCandidate(treeHit.id, c, bvh);
    }
    return best;
  }

  const handles = mergeSortedHandles(bvh.tree.query(box, mask), bvh.planes);
  for (const handle of handles) {
    const c = byHandle.get(handle)!;
    if (!passesFilter(world, handle, c, options, flags)) continue;
    testCandidate(handle, c, bvh);
    if (stopped) break;
  }
  return best;
}
