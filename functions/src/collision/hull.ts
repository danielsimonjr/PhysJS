import { convexHull2D, convexHull3D } from '@danielsimonjr/mathts-functions';
import type { ConvexPolyhedronShape } from '@danielsimonjr/physjs-core';
import type { ShapeKernel } from './kernels';
import { AXES, add, scale, cross, sub, dot, neg, unit, type Vec } from './vector';

const vertices = (s: ConvexPolyhedronShape) => s.vertices.map((v) => Array.from(v));

export function hullTriangles(
  shape: Pick<ConvexPolyhedronShape, 'indices'>,
  points: number[][]
): [number, number, number][] {
  return shape.indices ? shape.indices.map((t) => [t[0]!, t[1]!, t[2]!]) : convexHull3D(points);
}

/** A triangulated convex boundary is a sphere topologically. Check its
 * directed edges, connectedness and outward half-spaces before trusting
 * the supplied winding in ray clipping or volume integration. */
export function checkHullIndices(shape: Pick<ConvexPolyhedronShape, 'indices' | 'vertices'>) {
  if (!shape.indices) return;
  const count = shape.vertices.length;
  if (shape.indices.length !== 2 * count - 4)
    throw new RangeError('indices must triangulate all hull vertices');
  const origin = Array.from(shape.vertices[0]!);
  const local = shape.vertices.map((p) => sub(Array.from(p), origin));
  const size = local.reduce((s, p) => Math.max(s, Math.hypot(...p)), 0);
  if (!(size > 0 && Number.isFinite(size))) throw new RangeError('degenerate indexed hull');
  const points = local.map((v) => v.map((x) => x / size));
  const tolerance = 128 * Number.EPSILON;
  const links = points.map(() => new Set<number>());
  const unique = new Set(points.map((p) => p.join(',')));
  if (unique.size !== count) throw new RangeError('duplicate indexed hull vertex');
  for (const face of shape.indices) {
    const ids = Array.from(face);
    if (!ids.every((i) => Number.isSafeInteger(i) && i >= 0 && i < count))
      throw new RangeError('invalid hull vertex index');
    const a = points[ids[0]!]!;
    const normal = unit(cross(sub(points[ids[1]!]!, a), sub(points[ids[2]!]!, a)), tolerance);
    if (!normal) throw new RangeError('degenerate indexed hull face');
    let depth = 0;
    for (const p of points) {
      const gap = dot(normal, sub(p, a));
      if (gap > tolerance) throw new RangeError('indices must form an outward convex hull');
      depth = Math.max(depth, -gap);
    }
    if (depth <= tolerance) throw new RangeError('coplanar indexed hull');
    for (let k = 0; k < 3; k++) {
      const out = links[ids[k]!]!,
        target = ids[(k + 1) % 3]!;
      if (out.has(target)) throw new RangeError('duplicate directed hull edge');
      out.add(target);
    }
  }
  const seen = new Set([0]);
  for (const i of seen) {
    for (const j of links[i]!) {
      if (!links[j]!.has(i)) throw new RangeError('open indexed hull');
      seen.add(j);
    }
  }
  if (seen.size !== count) throw new RangeError('unconnected indexed hull vertex');
}

export function hullPerimeter(face: number[][], axis: Vec) {
  // A triangulation can retain interior points on a coplanar facet.
  // Clip only against the perimeter, including when the facet is an edge.
  const x = unit(cross(Math.abs(axis[0]!) < 0.8 ? AXES[0]! : AXES[1]!, axis))!;
  const y = cross(axis, x);
  const origin = face[0]!;
  const plane = face.map((p) => [dot(x, sub(p, origin)), dot(y, sub(p, origin))]);
  return convexHull2D(plane).map(([u, v]) => add(origin, add(scale(x, u!), scale(y, v!))));
}

function planes(shape: ConvexPolyhedronShape) {
  const points = vertices(shape);
  return hullTriangles(shape, points).map(([i, j, k]) => {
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
    checkHullIndices(shape);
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
    for (const face of hullTriangles(shape, points))
      for (const i of face) {
        if (highest - dot(points[i]!, d) <= 1e-9) indices.add(i);
      }
    const face = [...indices].map((i) => points[i]!);
    if (face.length <= 2) return face;
    if (shape.indices) return hullPerimeter(face, unit(d)!);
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
