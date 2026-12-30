/** Volume clipping against the geometry at the beginning of the step. */
import { convexHull3D } from '@danielsimonjr/mathts-functions';
import type {
  Aabb,
  ColliderRecord,
  ColliderHandle,
  ShapeDescriptor,
} from '@danielsimonjr/physjs-core';
import type { DynamicTree } from '../collision/dynamic-tree';
import { isHalfSpace, planeAt, touchesPlane } from '../collision/half-space';
import { pointToWorld, type Pose } from '../collision/pose';
import { shapeProxy } from '../collision/proxy';
import { add, scale, neg, dot, length, sub, unit } from '../collision/vector';
import { wakeBody } from '../dynamics/sleep';
import { axialIntersection, axialDepth } from './soft-axial-overlap';
import { ballIntersection } from './soft-ball-overlap';
import { nearest } from './soft-skin-query';
import { facetNormal } from './soft-skin';
import { eligibleSurface, type MovingFacet, type SurfaceOptions } from './soft-surface';
import { intersection, planeIntersection, type Polytope, type Shell } from './soft-overlap';
import { overlapPatch, polytopeDepth, pressureRadius } from './soft-overlap-patch';
import type { RigidRecoveryHit } from './soft-recovery';

// Local geometry is immutable. Replacements and newly attached shapes get
// distinct keys. Bodies can rotate or translate every step.
// Binary XYZ corner index. These faces also cover very thin boxes without
// reconstructing their hull from points.
const boxFaces = [
  [0, 1, 3],
  [0, 3, 2],
  [4, 5, 7],
  [4, 7, 6],
  [0, 1, 5],
  [0, 5, 4],
  [2, 3, 7],
  [2, 7, 6],
  [0, 2, 6],
  [0, 6, 4],
  [1, 3, 7],
  [1, 7, 5],
];
const triangles = new WeakMap<ShapeDescriptor, number[][]>();
function rigidPolytope(shape: ShapeDescriptor, pose: Pose): Polytope | undefined {
  let points: number[][], indices: number[][];
  if (shape.type === 'rectangle' || shape.type === 'polygon') {
    points = shapeProxy(shape, pose).planar!;
    indices = points.map((_, i) => [i, (i + 1) % points.length]);
  } else if (shape.type === 'box' || shape.type === 'convexPolyhedron') {
    const local =
      shape.type === 'box'
        ? Array.from({ length: 8 }, (_, i) =>
            [0, 1, 2].map((j) => shape.halfExtents[j]! * ((i >> j) & 1 ? 1 : -1))
          )
        : shape.vertices.map((p) => Array.from(p));
    let faces = shape.type === 'box' ? boxFaces : triangles.get(shape);
    if (!faces) {
      faces = convexHull3D(local).map((f) => [...f]);
      triangles.set(shape, faces);
    }
    indices = faces;
    points = local.map((p) => pointToWorld(pose, p));
  } else return;
  const faces: Polytope['faces'] = [];
  for (const face of indices) {
    const x = face.map((i) => points[i]!);
    const n = unit(facetNormal(x, [0, 0, 0]));
    if (!n) return;
    // Validated shape origins are at the volume centroid.
    faces.push({ x, n: dot(n, sub(x[0]!, pose.position)) < 0 ? neg(n) : n });
  }
  return { faces, points };
}

function probe(
  c: ColliderRecord,
  pose: Pose,
  options: NonNullable<SurfaceOptions['recovery']>,
  dt: number
) {
  const mode = options.rigidResponse;
  function withPatch(
    check: (s: Shell) => ReturnType<typeof intersection>,
    depthAt?: (x: number[]) => number
  ) {
    return (s: Shell) => {
      const hit = check(s);
      if (mode === 'balanced' || !depthAt) return hit && { ...hit, patch: undefined };
      const margin = options.overlapSkinVolume ? (c.contactSkin ?? 0) : 0;
      if (!hit && !options.overlapSkinVolume) return;
      const skin = options.overlapSkinVolume
        ? (pressureRadius(s.source) + margin) * (1 - options.overlapKeptDepth)
        : 0;
      const prediction = options.overlapSkinVolume ? options.overlapPredictionDistance : 0;
      // A rigid or deformable skin can reach a nearby shell even
      // when their interiors are disjoint. Locate the positive samples
      // without adding to the measured volume or penetration.
      let point = [0, 0, 0],
        total = 0;
      if (!hit) {
        if (!skin) return;
        for (const x of s.points) {
          const weight = Math.max(0, depthAt(x) + skin);
          point = add(point, scale(x, weight));
          total += weight;
        }
        if (!total) return;
      }
      const patch = {
        ...overlapPatch(
          s,
          depthAt,
          mode === 'rapier-normal',
          dt,
          options.maxPatchSpeed,
          1,
          skin,
          prediction
        ),
        mode,
      };
      if (hit) return { ...hit, patch };
      if (!patch.direction) return;
      return {
        patch,
        point: scale(point, 1 / total),
        normal: patch.direction,
        depth: 0,
        measure: 0,
      };
    };
  }
  const shape = c.shape;
  if (isHalfSpace(shape)) {
    const plane = planeAt(shape, pose);
    return withPatch(
      (shell: Shell) =>
        touchesPlane(plane, shell.box, 0)
          ? planeIntersection(shell, plane.origin, plane.normal)
          : undefined,
      (x) => dot(plane.normal, sub(plane.origin, x))
    );
  }
  if (shape.type === 'circle' || shape.type === 'sphere')
    return withPatch(
      (shell: Shell) => ballIntersection(shell, pose.position, shape.radius),
      (x) => shape.radius - length(sub(x, pose.position))
    );
  if (
    shape.type === 'capsule' ||
    shape.type === 'capsule2d' ||
    shape.type === 'cylinder' ||
    shape.type === 'cone'
  )
    return withPatch(
      (shell: Shell) => axialIntersection(shell, shape, pose),
      (x) => axialDepth(x, shape, pose)
    );
  const poly = rigidPolytope(shape, pose);
  if (poly)
    return withPatch(
      (shell: Shell) => intersection(shell, poly),
      (x) => polytopeDepth(x, poly)
    );
  return;
}

/** Find rigid colliders that overlap the supplied soft shells. */
export function rigidRecovery(
  tree: DynamicTree,
  shells: Shell[],
  owner: ReadonlyMap<MovingFacet, number>,
  options: NonNullable<SurfaceOptions['recovery']>,
  dt: number
) {
  const hits: RigidRecoveryHit[] = [];
  type Treatment = 'skip' | 'skin' | number[];
  const active = new Map<ColliderHandle, Map<number, Treatment>>();
  const pressure = options.rigidResponse !== 'balanced';
  // The shared tree initially holds geometric bounds for soft pairs.
  // Expand only after their pass so that a rigid body can reach the skin.
  if (pressure) {
    for (const [i, s] of shells.entries()) {
      const r = options.overlapSkinVolume ? pressureRadius(s.source) : s.source.radius;
      if (!r) continue;
      const { min, max } = s.box;
      tree.upsert(i, {
        min: [min[0] - r, min[1] - r, min[2] - r],
        max: [max[0] + r, max[1] + r, max[2] + r],
      });
    }
  }
  function visit(
    collider: ColliderHandle,
    c: ColliderRecord,
    { pose }: { pose: Pose },
    box?: Aabb
  ) {
    // Voxel blocks share hidden faces. Keep their seam-aware feature rows
    // until an overlap pass can operate on the actual union of blocks.
    if (c.voxel) return;
    const candidates = box ? tree.query(box) : shells.keys();
    let check: ReturnType<typeof probe>;
    for (const i of candidates) {
      const shell = shells[i]!;
      const { source } = shell;
      if (!eligibleSurface(source, c)) continue;
      check ??= probe(c, pose, options, dt);
      if (!check) return;
      const overlap = check(shell);
      if (!overlap && (!pressure || !(source.radius || c.contactSkin))) continue;
      const covered = active.get(collider) ?? new Map<number, Treatment>();
      active.set(collider, covered);
      if (!overlap) {
        covered.set(i, 'skin');
        continue;
      }
      // The reference has a penetration response for spatial half-spaces,
      // but no local velocity constraints on their unbounded faces.
      // A sphere surrounded by the shell receives the volume reaction alone.
      // Opposing face constraints would also accelerate the enclosing vertices.
      const inside =
        overlap.patch &&
        c.shape.type === 'sphere' &&
        shell.faces.every((face) => dot(face.n, sub(pose.position, face.x[0]!)) < 0);
      const velocity =
        overlap.patch && !inside && !(isHalfSpace(c.shape) && source.s.world.dims === 3);
      const axis = source.s.world.dims === 2 ? undefined : overlap.patch?.direction;
      covered.set(i, velocity ? (axis ?? overlap.normal) : 'skip');
      hits.push({
        ...overlap,
        a: { source, component: i },
        collider,
        rigidBody: c.body,
        targetSpeed: Math.min(options.pace, (options.correction * overlap.depth) / dt),
      });
      wakeBody(source.s.world, c.body);
    }
  }
  function response(f: MovingFacet, collider: ColliderHandle) {
    const i = owner.get(f);
    return i === undefined ? undefined : active.get(collider)?.get(i);
  }
  // If a sphere projects into a neighboring triangle, an extra impulse
  // at the shared edge would pull its contact normal away from the face.
  function ghost(f: MovingFacet, weights: readonly number[], center: readonly number[]) {
    const feature = f.vertices.filter((_, i) => weights[i]! > 0.001);
    if (feature.length === f.vertices.length) return false;
    const shell = shells[owner.get(f)!]!;
    const position = Array.from(center);
    return shell.faces.some(
      (face) =>
        face.vertices !== f.vertices &&
        feature.every((id) => face.vertices.includes(id)) &&
        nearest(face.x, position, face.n).b.every((w) => w > 0.001)
    );
  }
  return { hits, visit, response, ghost };
}
