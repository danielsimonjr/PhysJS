import { convexHull3D } from '@danielsimonjr/mathts-functions';
import type { ConvexPolyhedronShape } from '@danielsimonjr/physjs-core';
import type { ShapeKernel } from './kernels';
import { cross, sub, dot, neg, unit, type Vec } from './vector';

const vertices = (s: ConvexPolyhedronShape) => s.vertices.map((v) => Array.from(v));

function planes(shape: ConvexPolyhedronShape) {
  const points = vertices(shape);
  return convexHull3D(points).map(([i, j, k]) => {
    const a = points[i]!;
    const normal = unit(cross(sub(points[j]!, a), sub(points[k]!, a)));
    if (!normal) throw new RangeError('degenerate hull face');
    return { normal, offset: dot(normal, a) };
  });
}

// Shapes held by the world are immutable. A geometry edit replaces the
// shape object and the derived radius is recomputed on its first contact.
const innerRadius = new WeakMap<ConvexPolyhedronShape, number>();

/** Distance from the volume centroid (the shape origin) to its nearest face. */
export function hullInnerRadius(shape: ConvexPolyhedronShape) {
  let radius = innerRadius.get(shape);
  if (radius === undefined) {
    radius = planes(shape).reduce((r, p) => Math.min(r, Math.abs(p.offset)), Infinity);
    innerRadius.set(shape, radius);
  }
  return radius;
}

function support(shape: ConvexPolyhedronShape, d: Vec) {
  let max = -Infinity;
  let best = shape.vertices[0]!;
  for (const p of shape.vertices) {
    const h = p[0]! * d[0]! + p[1]! * d[1]! + p[2]! * d[2]!;
    if (h > max) {
      best = p;
      max = h;
    }
  }
  return Array.from(best);
}

export const HULL_KERNEL: ShapeKernel<ConvexPolyhedronShape> = {
  /** Validate the planes of a solid convex hull. */
  check(shape) {
    if (planes(shape).length < 4) throw new RangeError('expected a solid hull');
  },
  radius: () => 0,
  support,
  halfExtents: (shape) =>
    [0, 1, 2].map((i) => shape.vertices.reduce((bound, p) => Math.max(bound, Math.abs(p[i]!)), 0)),
  /** Find the hull feature that faces the query direction. */
  feature(shape, d) {
    const points = vertices(shape);
    const highest = dot(support(shape, d), d);
    const indices = new Set<number>();
    for (const face of convexHull3D(points))
      for (const i of face) {
        if (highest - dot(points[i]!, d) <= 1e-9) indices.add(i);
      }
    const face = [...indices].map((i) => points[i]!);
    if (face.length <= 2) return face;
    const origin = [0, 1, 2].map((k) => face.reduce((s, p) => s + p[k]!, 0) / face.length);
    const x = sub(face[0]!, origin);
    const y = cross(d, x);
    const angle = (p: number[]) => Math.atan2(dot(y, sub(p, origin)), dot(x, sub(p, origin)));
    return face.sort((a, b) => angle(a) - angle(b));
  },
  /** Clip a ray against the hull planes. */
  raycast(shape, origin, d) {
    let t = 0,
      exit = Infinity,
      normal = neg(d);
    for (const plane of planes(shape)) {
      const distance = plane.offset - dot(plane.normal, origin);
      const speed = dot(plane.normal, d);
      if (speed === 0) {
        if (distance < 0) return undefined;
        continue;
      }
      const at = distance / speed;
      if (speed < 0 && at > t) {
        t = at;
        normal = plane.normal;
      }
      if (speed > 0) exit = Math.min(exit, at);
      if (exit < t) return undefined;
    }
    return { t, normal };
  },
};

/** Inscribed regular frustum hull, centred at its volume centroid. A zero top radius gives a cone. */
export function frustumHull(
  bottomRadius: number,
  topRadius: number,
  height: number,
  sides = 24
): ConvexPolyhedronShape {
  if (
    ![bottomRadius, topRadius, height].every(Number.isFinite) ||
    bottomRadius <= 0 ||
    topRadius < 0 ||
    height <= 0 ||
    !Number.isSafeInteger(sides) ||
    sides < 3 ||
    sides > 4096
  )
    throw new RangeError('invalid frustum dimensions or sides');
  const a = bottomRadius,
    b = topRadius;
  const y = (height * (a * a + 2 * a * b + 3 * b * b)) / (4 * (a * a + a * b + b * b));
  const points: number[][] = [];
  for (const [radius, h] of [
    [a, -y],
    [b, height - y],
  ] as const) {
    if (radius === 0) {
      points.push([0, h, 0]);
      continue;
    }
    for (let i = 0; i < sides; i++) {
      const angle = (2 * Math.PI * i) / sides;
      points.push([radius * Math.cos(angle), h, radius * Math.sin(angle)]);
    }
  }
  return { type: 'convexPolyhedron', vertices: points };
}
