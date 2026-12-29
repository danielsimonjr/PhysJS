/** Oriented boundary integration of the intersection of two convex surfaces. */
import { COLLISION_DEFAULTS, type Aabb } from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, neg, scale, sub, unit } from '../collision/vector';
import { facetNormal } from './soft-skin';
import { nearest } from './soft-skin-query';
import type { MovingFacet } from './soft-surface';
import { softPair } from './soft-volume';

const { tolerance } = COLLISION_DEFAULTS;

interface Face {
  n: number[];
  x: number[][];
}

export interface Shell {
  faces: Face[];
  points: number[][];
  box: Aabb;
  /** Representative facet with the entire component's host support for filtering. */
  source: MovingFacet;
}

function distance(f: Face, p: number[]) {
  const o = f.x[0]!,
    n = f.n;
  return n[0]! * (p[0]! - o[0]!) + n[1]! * (p[1]! - o[1]!) + n[2]! * (p[2]! - o[2]!);
}

function crossing(a: number[], b: number[], u: number, v: number) {
  return add(a, scale(sub(b, a), u / (u - v)));
}

// Only proper interior crossings suppress a newly detected self-contact.
// A shared endpoint, coplanar touch or grazing contact still has a normal row.
export function selfCrossing(a: MovingFacet, b: MovingFacet) {
  function pierces(f: MovingFacet, g: MovingFacet) {
    const n = unit(facetNormal(f.start, [0, 0, 0]));
    if (!n) return false;
    const face = { n, x: f.start };
    const y = g.start;
    for (let i = 0; i < (y.length === 2 ? 1 : 3); i++) {
      const p = y[i]!,
        q = y[(i + 1) % y.length]!;
      const u = distance(face, p),
        v = distance(face, q);
      if (Math.min(u, v) >= -tolerance || Math.max(u, v) <= tolerance) continue;
      const hit = crossing(p, q, u, v);
      if (nearest(face.x, hit, n).b.every((w) => w > tolerance)) return true;
    }
    return false;
  }
  if (a.s.world.dims === 2) return pierces(a, b);
  return (a.start.length === 3 && pierces(a, b)) || (b.start.length === 3 && pierces(b, a));
}

// Facets of one mesh are contiguous. Only connect vertices within that mesh,
// even when two different skins happen to use the same particle indices.
export function* components(facets: readonly MovingFacet[]) {
  for (let lo = 0, hi = 0; lo < facets.length; lo = hi) {
    const first = facets[lo]!;
    const incidence = new Map<number, MovingFacet[]>();
    while (hi < facets.length) {
      const f = facets[hi]!;
      if (f.s !== first.s || f.mesh !== first.mesh) break;
      for (const v of f.vertices) {
        const list = incidence.get(v);
        if (list) list.push(f);
        else incidence.set(v, [f]);
      }
      hi++;
    }
    const seen = new Set<MovingFacet>();
    for (let i = lo; i < hi; i++) {
      const seed = facets[i]!;
      if (seen.has(seed)) continue;
      const group = [seed];
      seen.add(seed);
      for (const f of group)
        for (const v of f.vertices) {
          const list = incidence.get(v);
          if (!list) continue;
          for (const next of list)
            if (!seen.has(next)) {
              seen.add(next);
              group.push(next);
            }
          incidence.delete(v);
        }
      yield group;
    }
  }
}

/** A loop in 2D, a consistently wound triangulation in 3D. No capping of tears. */
export function convexShell(group: MovingFacet[]): Shell | undefined {
  const first = group[0]!;
  const d = first.s.world.dims;
  const pointsById = new Map<number, number[]>();
  const boundaries = new Map<string, number>();
  for (const f of group) {
    if (f.vertices.length !== d) return;
    for (const [k, i] of f.vertices.entries()) {
      pointsById.set(i, f.start[k]!);
      const j = f.vertices[(k + 1) % d]!;
      const key = d === 2 ? String(i) : softPair(i, j);
      const sign = (d === 2 ? k === 0 : i < j) ? 1 : -1;
      const prior = boundaries.get(key);
      if (prior !== undefined && prior !== -sign) return;
      boundaries.set(key, prior === undefined ? sign : 0);
    }
  }
  for (const sign of boundaries.values()) if (sign) return;
  const points = [...pointsById.values()];
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const center = [0, 0, 0];
  for (const p of points)
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i]!, p[i]!);
      max[i] = Math.max(max[i]!, p[i]!);
      center[i]! += (p[i]! - points[0]![i]!) / points.length;
    }
  const interior = add(center, points[0]!);
  const faces: Face[] = [];
  let reverse = false;
  for (const f of group) {
    const n = unit(facetNormal(f.start, [0, 0, 0]));
    if (!n) return;
    const face = { x: f.start, n };
    if (!faces.length) reverse = distance(face, interior) > 0;
    if (reverse) face.n = neg(n);
    if (distance(face, interior) >= -tolerance || points.some((p) => distance(face, p) > tolerance))
      return;
    faces.push(face);
  }
  const support = [...new Set(group.flatMap((f) => f.support))];
  return { faces, points, box: { min, max }, source: { ...first, support } };
}

function clip(points: number[][], plane: Face, d: number) {
  const inside = (p: number[]) => {
    const h = distance(plane, p);
    return Math.abs(h) <= tolerance ? 0 : h;
  };
  if (d === 2) {
    const a = points[0]!,
      b = points[1]!,
      u = inside(a),
      v = inside(b);
    if (u <= 0 && v <= 0) return points;
    if (u > 0 && v > 0) return [];
    const cut = crossing(a, b, u, v);
    return u > 0 ? [cut, b] : [a, cut];
  }
  const out: number[][] = [];
  let a = points[points.length - 1]!,
    u = inside(a);
  for (const b of points) {
    const v = inside(b);
    if ((u < 0 && v > 0) || (u > 0 && v < 0)) out.push(crossing(a, b, u, v));
    if (v <= 0) out.push(b);
    a = b;
    u = v;
  }
  return out;
}

/** Clip both boundaries. Integrate the resulting line/triangle patches by
 * coning them to a nearby origin. Their oriented areas on A also give the
 * derivative of the intersection measure under translations of A. */
export function intersection(a: Shell, b: Shell) {
  const d = a.source.s.world.dims;
  let escape = Infinity,
    axis = [0, 0, 0];
  const patches: { x: number[][]; n: number[]; weight: number; fromA: boolean }[] = [];
  for (const [s, t] of [
    [a, b],
    [b, a],
  ] as const) {
    for (const face of s.faces) {
      let depth = -Infinity;
      for (const p of t.points) depth = Math.max(depth, -distance(face, p));
      if (depth <= tolerance) return;
      if (depth < escape) {
        escape = depth;
        axis = s === a ? face.n : neg(face.n);
      }
      let x = face.x,
        weight = 1;
      for (const plane of t.faces) {
        // Two outward-coincident support planes describe one patch. Split
        // both the boundary integral and its one-sided shape derivative.
        if (
          dot(face.n, plane.n) > 1 - 1e-12 &&
          face.x.every((p) => Math.abs(distance(plane, p)) <= tolerance)
        )
          weight = 0.5;
        x = clip(x, plane, d);
        if (x.length < d) break;
      }
      if (x.length >= d) patches.push({ x, n: face.n, weight, fromA: s === a });
    }
  }
  if (!patches.length) return;
  const origin = patches[0]!.x[0]!;
  let measure = 0,
    area = 0,
    moment = [0, 0, 0],
    gradient = [0, 0, 0];
  for (const { x, n, weight, fromA } of patches) {
    const p = x[0]!,
      height = dot(sub(p, origin), n);
    for (let k = d - 1; k < x.length; k++) {
      const u = sub(x[k]!, p);
      const size = weight * (d === 2 ? length(u) : length(cross(u, sub(x[k - 1]!, p))) / 2);
      const volume = (size * height) / d;
      area += size;
      measure += volume;
      let sum = add(sub(p, origin), sub(x[k]!, origin));
      if (d === 3) sum = add(sum, sub(x[k - 1]!, origin));
      moment = add(moment, scale(sum, volume / (d + 1)));
      if (fromA) gradient = add(gradient, scale(n, size));
    }
  }
  if (!(measure > (tolerance * area) / d)) return;
  const point = add(origin, scale(moment, 1 / measure));
  const slope = length(gradient);
  // Full containment or coincident bodies can have zero shape derivative.
  // In that case move B toward its nearest supporting-plane exit.
  if (slope <= 1e-10 * area) return { point, measure, normal: axis, depth: escape };
  return { point, measure, normal: scale(gradient, 1 / slope), depth: measure / slope };
}
