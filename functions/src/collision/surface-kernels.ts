/** Zero-thickness, two-sided terrain features in their local frame. */
import { rayTriangleIntersect } from '@danielsimonjr/mathts-functions';
import {
  COLLISION_DEFAULTS,
  type Segment2dShape,
  type SegmentShape,
  type TriangleShape,
} from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, neg, scale, sub, unit, type Vec } from './vector';
import type { ShapeKernel } from './kernels';

const endpoints = (shape: Segment2dShape): [number[], number[]] => {
  const [a, b] = shape.vertices;
  return [
    [a[0]!, a[1]!, 0],
    [b[0]!, b[1]!, 0],
  ];
};

const endpoints3d = (shape: SegmentShape): [number[], number[]] => {
  const [a, b] = shape.vertices;
  return [Array.from(a), Array.from(b)];
};

const triangle = (shape: TriangleShape): [number[], number[], number[]] => {
  const [a, b, c] = shape.vertices;
  return [Array.from(a), Array.from(b), Array.from(c)];
};

function support(points: number[][], d: Vec): number[] {
  return points.reduce((p, q) => (dot(p, d) >= dot(q, d) ? p : q));
}

function feature(points: number[][], d: Vec): number[][] {
  const high = dot(support(points, d), d);
  return points.filter((p) => high - dot(p, d) <= COLLISION_DEFAULTS.tolerance);
}

const extent = (points: number[][]) =>
  [0, 1, 2].map((k) => Math.max(...points.map((p) => Math.abs(p[k]!))));
const faceRay = (normal: number[], d: Vec) => (dot(normal, d) > 0 ? neg(normal) : normal);

export const SEGMENT_KERNEL: ShapeKernel<Segment2dShape> = {
  /** Validate the segment endpoints. */
  check(shape) {
    const [a, b] = endpoints(shape);
    if (shape.vertices.length !== 2 || !unit(sub(b, a)))
      throw new RangeError('segment2d requires two distinct vertices');
  },
  radius: () => 0,
  halfExtents: (shape) => extent(endpoints(shape)),
  ends: endpoints,
  support: (shape, d) => support(endpoints(shape), d),
  feature: (shape, d) => feature(endpoints(shape), d),
  /** Intersect a ray with the segment. */
  raycast(shape, o, d) {
    const [a, b] = endpoints(shape);
    const edge = sub(b, a);
    const det = cross(d, edge)[2]!;
    if (det === 0) return undefined;
    const v = sub(a, o);
    const t = cross(v, edge)[2]! / det;
    const u = cross(v, d)[2]! / det;
    if (t < 0 || u < 0 || u > 1) return undefined;
    return { t, normal: faceRay(unit([edge[1]!, -edge[0]!, 0])!, d) };
  },
};

export const SEGMENT3D_KERNEL: ShapeKernel<SegmentShape> = {
  /** Validate the 3-D segment endpoints. */
  check(shape) {
    const [a, b] = endpoints3d(shape);
    if (shape.vertices.length !== 2 || !unit(sub(b, a)))
      throw new RangeError('segment requires two distinct vertices');
  },
  radius: () => 0,
  halfExtents: (shape) => extent(endpoints3d(shape)),
  ends: endpoints3d,
  support: (shape, d) => support(endpoints3d(shape), d),
  /** Select the supported segment endpoints for a direction. */
  feature(shape, d) {
    const [a, b] = endpoints3d(shape);
    const e = unit(sub(b, a))!;
    return Math.abs(dot(e, d)) <= COLLISION_DEFAULTS.featureAlignment * length(d)
      ? [a, b]
      : [dot(b, d) >= dot(a, d) ? b : a];
  },
  /** Intersect a 3-D ray with the line segment within collision tolerance. */
  raycast(shape, o, d) {
    const [a, b] = endpoints3d(shape);
    const edge = sub(b, a);
    const len = length(edge);
    const e = scale(edge, 1 / len);
    const w0 = sub(o, a);
    const c = dot(d, e);
    const k = 1 - c * c;
    const s0 = dot(w0, e);
    const r0 = dot(w0, d);
    const originScale = length(o);
    const tol = (t: number) => COLLISION_DEFAULTS.tolerance * Math.max(1, len, originScale, t);
    if (k > 1e-12) {
      let s = Math.max(0, Math.min(len, (s0 - c * r0) / k));
      let t = Math.max(0, c * s - r0);
      if (t === 0) s = Math.max(0, Math.min(len, s0));
      const pRay = add(o, scale(d, t));
      const pSeg = add(a, scale(e, s));
      if (length(sub(pRay, pSeg)) > tol(t)) return undefined;
      const normal = unit(add(neg(d), scale(e, c))) ?? neg(d);
      return { t, normal };
    }
    const perpDist = length(sub(w0, scale(e, s0)));
    if (s0 >= -tol(0) && s0 <= len + tol(0)) {
      if (perpDist > tol(0)) return undefined;
      return { t: 0, normal: neg(d) };
    }
    if (s0 < 0 && c > 0) {
      const t = -s0 / c;
      if (perpDist > tol(t)) return undefined;
      return { t, normal: neg(d) };
    }
    if (s0 > len && c < 0) {
      const t = (len - s0) / c;
      if (perpDist > tol(t)) return undefined;
      return { t, normal: neg(d) };
    }
    return undefined;
  },
};

export const TRIANGLE_KERNEL: ShapeKernel<TriangleShape> = {
  /** Validate the triangle vertices. */
  check(shape) {
    const [a, b, c] = triangle(shape);
    if (shape.vertices.length !== 3 || !unit(cross(sub(b, a), sub(c, a))))
      throw new RangeError('triangle requires three non-collinear vertices');
  },
  radius: () => 0,
  halfExtents: (shape) => extent(triangle(shape)),
  support: (shape, d) => support(triangle(shape), d),
  feature: (shape, d) => feature(triangle(shape), d),
  /** Intersect a ray with the triangle. */
  raycast(shape, o, d) {
    const [a, b, c] = triangle(shape);
    const hit = rayTriangleIntersect(o, d, a, b, c);
    if (!hit) return undefined;
    return { t: hit.t, normal: faceRay(unit(cross(sub(b, a), sub(c, a)))!, d) };
  },
};
