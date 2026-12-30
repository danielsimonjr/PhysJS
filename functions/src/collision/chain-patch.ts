/** Per-segment discrete contacts for chains using the Box2D corner policy. */
import {
  COLLISION_DEFAULTS,
  type ColliderRecord,
  type ContactPoint,
} from '@danielsimonjr/physjs-core';
import type { Proximity } from './narrowphase';
import type { Proxy } from './proxy';
import { add, dot, length, neg, scale, sub, unit, type Vec } from './vector';

interface Patch {
  normal: number[];
  points: ContactPoint[];
}
const right = (t: Vec) => [t[1]!, -t[0]!, 0];
const point = (p: Vec, depth: number): ContactPoint => ({ position: [p[0]!, p[1]!, 0], depth });
function turn(t: Vec, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return [c * t[0]! - s * t[1]!, s * t[0]! + c * t[1]!, 0];
}

/** Clip the incident edge to the finite reference span. Both projected ends
 * belong to the same patch, even when one end has a positive separation. */
function clip(
  ref: readonly [Vec, Vec],
  inc: readonly [Vec, Vec],
  normal: number[],
  radius: number,
  planeOnSolid: boolean
): Patch | undefined {
  const [a, b] = ref,
    [u, v] = inc;
  const span = sub(b, a);
  const squared = dot(span, span);
  // Preserve a zero-width endpoint patch when a common rotation places
  // the two copies of a shared vertex a few rounding units apart.
  const tolerance =
    (32 * Number.EPSILON * Math.max(1, ...a.map(Math.abs), ...b.map(Math.abs))) /
    Math.sqrt(squared);
  const projection = (q: Vec) => {
    const value = dot(sub(q, a), span) / squared;
    if (Math.abs(value) <= tolerance) return 0;
    if (Math.abs(value - 1) <= tolerance) return 1;
    return value;
  };
  const start = projection(u),
    end = projection(v);
  // The incident edge must arrive at the reference from the opposite
  // direction. At a concave seam, an edge facing away across either
  // endpoint is hidden even if its undirected projection intersects.
  if (start < 0 || end > 1) return;
  const delta = sub(v, u);
  const factors = [0, 1];
  if (start !== end) {
    const lower = -start / (end - start),
      upper = (1 - start) / (end - start);
    factors[0] = Math.max(0, Math.min(lower, upper));
    factors[1] = Math.min(1, Math.max(lower, upper));
  }
  const axis = planeOnSolid ? neg(normal) : normal;
  const points = factors.map((f) => {
    const q = add(u, scale(delta, f));
    const depth = radius - dot(sub(q, a), axis);
    return point(add(q, scale(axis, depth / 2 - (planeOnSolid ? 0 : radius))), depth);
  });
  return { normal, points: points.sort((p, q) => q.depth - p.depth) };
}

/** Construct a chain-facing patch. The caller reverses the normal when the
 * chain is the second collider. The pair has already passed its core gap test. */
export function chainPatch(
  chain: ColliderRecord,
  segment: Proxy,
  solid: Proxy,
  near: Proximity,
  first: boolean
): Patch | undefined {
  const [a, b] = segment.ends!;
  const edge = sub(b, a);
  const size = length(edge);
  if (!(size > 0 && Number.isFinite(size))) return;
  const t = scale(edge, 1 / size),
    n = right(t);
  const prev = chain.previousTurn,
    next = chain.nextTurn;
  const before = prev === undefined ? undefined : turn(t, -prev);
  const after = next === undefined ? undefined : turn(t, next);
  const offset = dot(sub(solid.center, a), n);
  const tol = 32 * Number.EPSILON * Math.max(1, size, ...a.map(Math.abs), ...b.map(Math.abs));
  const vertices = solid.planar!;
  const r = solid.radius;
  if (vertices.length === 1) {
    // The circle centre must project out of the previous edge and no
    // farther than the start of the next. A convex corner can satisfy
    // these inequalities on both segments. Equality belongs to the first.
    if (offset < -tol) return;
    const s = dot(sub(solid.center, a), t);
    if (s <= tol && before && dot(sub(solid.center, a), before) <= tol) return;
    if (s >= size - tol && after && dot(sub(solid.center, b), after) > tol) return;
    const p = s <= 0 ? a : s >= size ? b : add(a, scale(t, s));
    const d = sub(solid.center, p);
    const normal = unit(d, tol) ?? n,
      depth = -near.separation;
    return { normal, points: [point(add(p, scale(normal, -depth / 2)), depth)] };
  }

  // The angular allowance and 0.5 mm switch between distance and
  // penetration axes are the metre-scale Box2D 3.2 conventions.
  const turnTolerance = Math.asin(0.01);
  const tail = before && Math.sin(prev!) >= 0.01 ? right(before) : undefined;
  const head = after && Math.sin(next!) >= 0.01 ? right(after) : undefined;
  if (
    offset < -tol &&
    !(tail && dot(sub(solid.center, a), tail) >= -tol) &&
    !(head && dot(sub(solid.center, b), head) >= -tol)
  )
    return;

  // Each polygon edge supplies a candidate normal from the chain to the
  // solid. Inward bends have no exposed arc, so they use only the chain face.
  const count = vertices.length;
  const sides: { edge: readonly [Vec, Vec]; axis: number[] }[] = [];
  for (const [i, u] of vertices.entries()) {
    const v = vertices[(i + 1) % count]!;
    const direction = unit(sub(v, u));
    if (!direction) return;
    sides.push({ edge: [u, v] as const, axis: neg(right(direction)) });
  }
  function classify(axis: Vec) {
    const angle = Math.atan2(dot(axis, t), dot(axis, n));
    const limit =
      angle <= 0 ? (tail ? prev : before ? 0 : Math.PI / 2) : head ? next : after ? 0 : Math.PI / 2;
    return !limit ? 'face' : Math.abs(angle) > limit + turnTolerance ? 'hidden' : 'exposed';
  }
  function polygon(index: number) {
    const side = sides[index]!;
    const neighbor = dot(side.axis, t) <= 0 ? tail : head;
    if (neighbor && dot(neighbor, side.axis) > dot(n, side.axis) + 32 * Number.EPSILON) return;
    return clip(side.edge, [a, b], side.axis, r, true);
  }
  function face(index: number) {
    const left = sides[(index + count - 1) % count]!,
      right = sides[index]!;
    // At a symmetric tip both incident edges have the same alignment.
    // Resolve that tie in vertex order, even after a large translation.
    const span = Math.min(length(sub(...left.edge)), length(sub(...right.edge)));
    const incident = dot(left.axis, n) - dot(right.axis, n) > tol / span ? left : right;
    return clip([a, b], incident.edge, n, r, false);
  }
  const separation = (base: Vec, axis: Vec) => {
    let gap = Infinity,
      index = 0;
    vertices.forEach((p, i) => {
      const d = dot(sub(p, base), axis);
      if (d < gap - tol) {
        gap = d;
        index = i;
      }
    });
    return { gap, index };
  };
  const support = separation(a, n);
  if (offset >= -tol && near.coreGap > 0.0005) {
    const witness = first ? near.pointA : near.pointB;
    const u = dot(sub(witness, a), t);
    if (u > tol && u < size - tol) return face(support.index);
    const axis = first ? near.normal : neg(near.normal);
    const other = add(witness, scale(axis, near.coreGap));
    const vertex = vertices.findIndex(
      (p) => length(sub(other, p)) <= Math.max(tol, COLLISION_DEFAULTS.tolerance)
    );
    if (vertex >= 0) {
      switch (classify(axis)) {
        case 'hidden':
          return;
        case 'face':
          return face(vertex);
        case 'exposed':
          return { normal: axis, points: [point(witness, r - near.coreGap)] };
      }
    }
    let index = 0;
    for (let i = 1; i < count; i++)
      if (dot(sides[i]!.axis, axis) > dot(sides[index]!.axis, axis)) index = i;
    switch (classify(sides[index]!.axis)) {
      case 'hidden':
        return;
      case 'face':
        return clip([a, b], sides[index]!.edge, n, r, false);
      case 'exposed':
        return polygon(index);
    }
  }
  // Overlapping cores require a separating-axis test. Each adjacent face
  // votes on ownership but cannot supply a contact on this segment.
  const gap = Math.max(
    support.gap,
    tail ? separation(a, tail).gap : -Infinity,
    head ? separation(b, head).gap : -Infinity
  );
  let best = gap,
    index = -1;
  for (const [i, side] of sides.entries()) {
    if (classify(side.axis) !== 'exposed') continue;
    const d = dot(sub(side.edge[0], dot(side.axis, t) > 0 ? b : a), side.axis);
    if (d > best + tol) {
      best = d;
      index = i;
    }
  }
  if (index >= 0) return polygon(index);
  return gap <= support.gap + tol ? face(support.index) : undefined;
}
