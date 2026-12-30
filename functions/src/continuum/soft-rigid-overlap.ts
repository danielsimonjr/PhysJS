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
import { neg, dot, sub, unit } from '../collision/vector';
import { wakeBody } from '../dynamics/sleep';
import { axialIntersection } from './soft-axial-overlap';
import { ballIntersection } from './soft-ball-overlap';
import { facetNormal } from './soft-skin';
import { eligibleSurface, type MovingFacet, type SurfaceOptions } from './soft-surface';
import { intersection, planeIntersection, type Polytope, type Shell } from './soft-overlap';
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

function probe(c: ColliderRecord, pose: Pose) {
  const shape = c.shape;
  if (isHalfSpace(shape)) {
    const plane = planeAt(shape, pose);
    return (shell: Shell) =>
      touchesPlane(plane, shell.box, 0)
        ? planeIntersection(shell, plane.origin, plane.normal)
        : undefined;
  }
  if (shape.type === 'circle' || shape.type === 'sphere')
    return (shell: Shell) => ballIntersection(shell, pose.position, shape.radius);
  if (
    shape.type === 'capsule' ||
    shape.type === 'capsule2d' ||
    shape.type === 'cylinder' ||
    shape.type === 'cone'
  )
    return (shell: Shell) => axialIntersection(shell, shape, pose);
  const poly = rigidPolytope(shape, pose);
  if (poly) return (shell: Shell) => intersection(shell, poly);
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
  const active = new Map<ColliderHandle, Set<number>>();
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
      check ??= probe(c, pose);
      if (!check) return;
      const overlap = check(shell);
      if (!overlap) continue;
      const covered = active.get(collider) ?? new Set<number>();
      covered.add(i);
      active.set(collider, covered);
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
  function skip(f: MovingFacet, collider: ColliderHandle) {
    const i = owner.get(f);
    return i !== undefined && active.get(collider)?.has(i) === true;
  }
  return { hits, visit, skip };
}
