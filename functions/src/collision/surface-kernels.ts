/** Zero-thickness, two-sided terrain features in their local frame. */
import { rayTriangleIntersect } from '@danielsimonjr/mathts-functions';
import {
  COLLISION_DEFAULTS,
  type Segment2dShape,
  type TriangleShape,
} from '@danielsimonjr/physjs-core';
import { cross, dot, neg, sub, unit, type Vec } from './vector';
import type { ShapeKernel } from './kernels';

const endpoints = (shape: Segment2dShape): [number[], number[]] => {
  const [a, b] = shape.vertices;
  return [
    [a[0]!, a[1]!, 0],
    [b[0]!, b[1]!, 0],
  ];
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
