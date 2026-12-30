/** Unbounded convex solids. A point p is inside if n · (p - origin) <= 0. */
import type {
  Aabb,
  ShapeDescriptor,
  HalfSpaceShape,
  HalfSpace2dShape,
} from '@danielsimonjr/physjs-core';
import type { ShapeKernel } from './kernels';
import { directionToWorld, type Pose } from './pose';
import { cross, dot, neg, sub, unit, type Vec } from './vector';

type HalfSpace = HalfSpaceShape | HalfSpace2dShape;

/** Narrow a shape descriptor to a half-space. */
export function isHalfSpace(shape: ShapeDescriptor): shape is HalfSpace {
  return shape.type === 'halfSpace' || shape.type === 'halfSpace2d';
}

/** Read the normal of a half-space in local coordinates. */
export function halfSpaceNormal({ normal }: HalfSpace): number[] {
  const n = [normal[0]!, normal[1]!, normal[2] ?? 0];
  // The largest component is scaled into [-1,1] before squaring. This also
  // accepts very small and very large normal vectors without changing units.
  const size = Math.max(...n.map(Math.abs));
  if (!size) throw new RangeError('half-space normal must be nonzero');
  return unit(n.map((x) => x / size))!;
}

/** Transform the plane origin and normal into world coordinates. */
export function planeAt(shape: HalfSpace, pose: Pose) {
  return { origin: pose.position, normal: unit(directionToWorld(pose, halfSpaceNormal(shape)))! };
}

/** True enclosing AABB. Only an axis-aligned boundary has a finite end. */
export function halfSpaceBounds(
  shape: HalfSpace,
  pose: Pose,
  margin: number,
  rotating = false
): Aabb {
  const { normal: n, origin } = planeAt(shape, pose);
  const min: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const max: [number, number, number] = [Infinity, Infinity, Infinity];
  if (shape.type === 'halfSpace2d') {
    min[2] = margin === 0 ? 0 : -margin;
    max[2] = margin;
  }
  if (!rotating) {
    const k = n.findIndex((x) => x !== 0);
    if (n.every((x, i) => i === k || x === 0)) {
      if (n[k]! > 0) max[k] = origin[k]! + margin;
      else min[k] = origin[k]! - margin;
    }
  }
  return { min, max };
}

/** Test the box corner with minimum signed distance. All box coordinates are finite. */
export function touchesPlane(plane: ReturnType<typeof planeAt>, box: Aabb, margin = 0) {
  const { origin, normal } = plane;
  let distance = 0;
  for (let k = 0; k < 3; k++) {
    const n = normal[k]!;
    if (n !== 0) distance += n * ((n > 0 ? box.min[k]! : box.max[k]!) - origin[k]!);
  }
  return distance <= margin;
}

/** Two half-spaces overlap unless parallel, facing away from one another and separated. */
export function sharedSpace(a: Vec, n: Vec, b: Vec, m: Vec) {
  return dot(n, m) >= 0 || cross(n, m).some((x) => x !== 0) || dot(n, sub(b, a)) <= 0;
}

function unbounded(): never {
  throw new RangeError('a half-space has no bounded support feature');
}

export const HALF_SPACE_KERNEL: ShapeKernel<HalfSpace> = {
  check: halfSpaceNormal,
  radius: () => 0,
  halfExtents: (s) => [Infinity, Infinity, s.type === 'halfSpace2d' ? 0 : Infinity],
  support: unbounded,
  feature: unbounded,
  /** Intersect a ray with the boundary plane. */
  raycast(shape, p, d) {
    const normal = halfSpaceNormal(shape);
    const height = dot(normal, p);
    if (height <= 0) return { t: 0, normal: neg(d) };
    const speed = -dot(normal, d);
    if (speed <= 0) return;
    const t = height / speed;
    return Number.isFinite(t) ? { t, normal } : undefined;
  },
};
