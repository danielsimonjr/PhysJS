import type { NumericInput } from '@danielsimonjr/physjs-core';
import { readValue } from '../world/validate';
import { scalar } from './common';
import type { SoftSkin } from './soft-binding';
import { facetNormal, geometry, sampleSoftSkin, type SoftSkinPoint } from './soft-skin';

/** Intersection with a soft skin. */
export interface SoftSkinHit extends SoftSkinPoint {
  /** Euclidean distance to the surface, in metres. */
  readonly distance: number;
  readonly normal: readonly number[];
}

/** Point projected onto a deformable skin. */
export interface SoftSkinProjection extends SoftSkinHit {
  /** Nonzero winding of an oriented closed surface. Always false for an open surface. */
  readonly inside: boolean;
}

const difference = (a: number[], b: number[]) => a.map((x, k) => x - b[k]!);
const dot = (a: number[], b: number[]) => a.reduce((v, x, i) => v + x * b[i]!, 0);
const length = (v: number[]) => Math.hypot(...v);
const scale = (v: number[], a: number) => v.map((x) => x * a);
const along = (p: number[], d: number[], t: number) => p.map((x, k) => x + t * d[k]!);
const tolerance = 64 * Number.EPSILON;
const det = (a: number[], b: number[], c: number[]) =>
  a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) +
  a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) +
  a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);

function normal(x: number[][]) {
  const n = facetNormal(x, []);
  const r = length(n);
  return r > 0 && Number.isFinite(r) ? scale(n, 1 / r) : undefined;
}

/** The barycentric coordinates of the orthogonal projection onto the supporting plane. */
function onFace(x: number[][], p: number[], n: number[]) {
  const e = difference(x[1]!, x[0]!),
    a = difference(p, x[0]!);
  let b: number[];
  if (x.length === 2) {
    const t = dot(e, a) / dot(e, e);
    b = [1 - t, t];
  } else {
    const f = difference(x[2]!, x[0]!);
    const area = det(e, f, n);
    const u = det(a, f, n) / area,
      v = det(e, a, n) / area;
    b = [1 - u - v, u, v];
  }
  return b.every((v) => v >= -tolerance && v <= 1 + tolerance)
    ? b.map((v) => Math.max(0, v))
    : undefined;
}

/** Closest double-sided surface crossing. A ray from inside returns the exit. */
export function raycastSoftSkin(
  skin: SoftSkin,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance = Infinity
): SoftSkinHit | undefined {
  const d = skin.body.world.dims;
  const o = readValue('origin', origin, { components: d, rule: 'finite' });
  const raw = readValue('direction', direction, { components: d, rule: 'finite' });
  const size = scalar('direction length', length(raw));
  const ray = raw.map((x) => x / size);
  scalar('maxDistance', maxDistance, 'positiveOrInfinite');
  const { coordinates, buffers } = geometry(skin);
  let best: { element: number; b: number[]; normal: number[]; distance: number } | undefined;
  for (const element of buffers.elementIds) {
    const x = skin.elements[element]!.vertices.map((v) => coordinates[v]!);
    const n = normal(x);
    if (!n) continue;
    const denominator = dot(n, ray);
    if (Math.abs(denominator) <= tolerance) continue;
    const t = dot(n, difference(x[0]!, o)) / denominator;
    if (t < 0 || t > maxDistance || (best && t >= best.distance)) continue;
    const b = onFace(x, along(o, ray, t), n);
    if (b) best = { element, b, normal: denominator > 0 ? scale(n, -1) : n, distance: t };
  }
  if (!best) return;
  return {
    ...sampleSoftSkin(skin, best.element, best.b),
    normal: best.normal,
    distance: best.distance,
  };
}

/** Find the nearest point on the face or its boundary. */
export function nearest(x: number[][], p: number[], n: number[]) {
  const b = onFace(x, p, n);
  if (b) return { b, distance: Math.abs(dot(n, difference(p, x[0]!))) };
  // An exterior planar projection is closest to an edge or one of its endpoints.
  let weights: number[] = [],
    distance = Infinity;
  for (let i = 0; i < (x.length === 2 ? 1 : 3); i++) {
    const j = (i + 1) % x.length;
    const edge = difference(x[j]!, x[i]!);
    const a = difference(p, x[i]!);
    const t = Math.max(0, Math.min(1, dot(a, edge) / dot(edge, edge)));
    const r = length(along(a, edge, -t));
    if (r < distance) {
      weights = x.map(() => 0);
      weights[i] = 1 - t;
      weights[j] = t;
      distance = r;
    }
  }
  return { b: weights, distance };
}

// Signed angle (2D) or solid angle (3D). No ray direction or vertex tie-breaking needed.
function angle(x: number[][], p: number[]) {
  const dirs = x.map((q) => {
    const u = difference(q, p),
      r = length(u);
    return r ? scale(u, 1 / r) : u;
  });
  const a = dirs[0]!,
    b = dirs[1]!;
  if (dirs.length === 2) return Math.atan2(a[0]! * b[1]! - a[1]! * b[0]!, dot(a, b));
  const c = dirs[2]!;
  return 2 * Math.atan2(det(a, b, c), 1 + dot(a, b) + dot(a, c) + dot(b, c));
}

/** Nearest point on the surviving skin, including its host weights and velocity. */
export function projectSoftSkin(
  skin: SoftSkin,
  point: NumericInput
): SoftSkinProjection | undefined {
  const d = skin.body.world.dims;
  const p = readValue('point', point, { components: d, rule: 'finite' });
  const { coordinates, buffers } = geometry(skin);
  let best: { element: number; b: number[]; normal: number[]; distance: number } | undefined;
  let winding = 0,
    closed = buffers.closed;
  for (const element of buffers.elementIds) {
    const x = skin.elements[element]!.vertices.map((v) => coordinates[v]!);
    const n = normal(x);
    if (!n) {
      closed = false;
      continue;
    }
    const { b, distance } = nearest(x, p, n);
    if (!best || distance < best.distance) best = { element, b, normal: n, distance };
    if (closed) winding += angle(x, p);
  }
  if (!best) return;
  const inside =
    closed && (best.distance === 0 || Math.abs(winding) > (d === 2 ? Math.PI : 2 * Math.PI));
  return {
    ...sampleSoftSkin(skin, best.element, best.b),
    distance: best.distance,
    normal: best.normal,
    inside,
  };
}
