/** Global distance of two cubic Hermite spans. The tensor-product
 * difference surface has the sixteen Bézier controls B[j] - A[i]. */
import { inner } from './shell-distance';
import { InvalidDeformation } from './nonlinear';
import { controls, cubic, subset } from './ancf-contact';
import type { AncfCable, SparseAncfCable } from './ancf-cable';

type V = number[];
type Model = AncfCable | SparseAncfCable;
const xyz = [0, 1, 2];
const difference = (x: V, y: V) => xyz.map((k) => x[k]! - y[k]!);
const half = (x: V, y: V) => xyz.map((k) => 0.5 * (x[k]! + y[k]!));

function split(p: V[]) {
  const q = half(p[0]!, p[1]!),
    r = half(p[1]!, p[2]!),
    s = half(p[2]!, p[3]!);
  const u = half(q, r),
    v = half(r, s),
    w = half(u, v);
  return [
    [p[0]!, q, u, w],
    [w, v, s, p[3]!],
  ];
}
function sample(p: V[], t: number) {
  const u = 1 - t;
  const value: V = [],
    slope: V = [],
    second: V = [];
  for (const k of xyz) {
    const a = p[0]![k]!,
      b = p[1]![k]!,
      c = p[2]![k]!,
      d = p[3]![k]!;
    value.push(u * u * (u * a + 3 * t * b) + t * t * (3 * u * c + t * d));
    slope.push(3 * (u * u * (b - a) + 2 * u * t * (c - b) + t * t * (d - c)));
    second.push(6 * (u * (c - 2 * b + a) + t * (d - 2 * c + b)));
  }
  return { value, slope, second };
}
interface Hit {
  t: number;
  u: number;
  delta: V;
  distance: number;
}

export function pairControls(m: Model, displacement: Float64Array, a: number, b: number) {
  const first = m.elements[a]!,
    second = m.elements[b]!;
  const origin = xyz.map((k) => m.rest[first.dofs[k]!]! + displacement[first.dofs[k]!]!);
  const A = controls(m, displacement, first, origin),
    B = controls(m, displacement, second, origin);
  return A.flatMap((p) => B.map((q) => difference(q, p)));
}

/** A Newton solution supplies an upper bound. Support planes for
 * both Bézier hulls certify every discarded parameter rectangle.
 * Each outer edge is minimized separately using its quintic roots. */
export function pairFoot(p: V[]): Hit {
  const A = [0, 4, 8, 12].map((i) => difference(p[0]!, p[i]!)),
    B = p.slice(0, 4);
  const size = Math.max(...p.map((v) => Math.hypot(...v)));
  if (!Number.isFinite(size)) throw new InvalidDeformation('Non-finite cable separation');
  const tolerance = 2e-12 * size;
  let best: Hit = { t: 0, u: 0, delta: p[0]!, distance: Math.hypot(...p[0]!) };
  const consider = (t: number, u: number, delta: V) => {
    const distance = Math.hypot(...delta);
    if (distance < best.distance) best = { t, u, delta, distance };
  };
  for (const edge of [0, 1]) {
    const i = edge * 3;
    const x = cubic(p.slice(4 * i, 4 * i + 4));
    consider(edge, x.parameter, x.delta);
    const y = cubic([0, 4, 8, 12].map((j) => p[j + i]!));
    consider(y.parameter, edge, y.delta);
  }
  function refine(t: number, u: number) {
    for (let i = 0; i < 16; i++) {
      const a = sample(A, t),
        b = sample(B, u),
        d = difference(b.value, a.value);
      const x = inner(a.slope, a.slope) - inner(d, a.second),
        y = inner(b.slope, b.slope) + inner(d, b.second),
        z = -inner(a.slope, b.slope);
      const det = x * y - z * z;
      if (!(x > 0 && det > 0)) return;
      const h = inner(d, a.slope),
        k = -inner(d, b.slope);
      const dt = (h * y - k * z) / det,
        du = (k * x - h * z) / det;
      if (Math.max(Math.abs(dt), Math.abs(du)) < 1e-13) {
        consider(t, u, d);
        return;
      }
      t += dt;
      u += du;
      if (!(t > 0 && t < 1 && u > 0 && u < 1)) return;
    }
  }
  let budget = 8192;
  function visit(a: V[], b: V[], t: number, u: number, dt: number, du: number, depth: number) {
    if (best.distance <= tolerance) return;
    // Projecting onto any direction gives a lower bound for the distance.
    const separated = (v: V, mag: number) => {
      if (!mag) return false;
      return (
        Math.min(...b.map((q) => inner(q, v))) - Math.max(...a.map((q) => inner(q, v))) >=
        mag * (best.distance - tolerance)
      );
    };
    if (separated(best.delta, best.distance)) return;
    // A different support direction is critical for remote patches and
    // for curves with several isolated close approaches.
    const d = difference(half(b[0]!, b[3]!), half(a[0]!, a[3]!));
    if (separated(d, Math.hypot(...d))) return;
    if (--budget < 0 || depth >= 84)
      throw new InvalidDeformation('Indeterminate cable pair distance. Refine the spans.');
    refine(t + 0.5 * dt, u + 0.5 * du);
    if (best.distance <= tolerance || separated(best.delta, best.distance)) return;
    const diameter = (x: V[]) =>
      Math.max(...x.slice(1).map((v) => Math.hypot(...difference(v, x[0]!))));
    if (diameter(a) >= diameter(b)) {
      for (const [i, r] of split(a).entries())
        visit(r, b, t + i * dt * 0.5, u, dt * 0.5, du, depth + 1);
    } else {
      for (const [i, r] of split(b).entries())
        visit(a, r, t, u + i * du * 0.5, dt, du * 0.5, depth + 1);
    }
  }
  visit(A, B, 0, 0, 1, 1, 0);
  return best;
}

export function nearerPair(
  m: Model,
  displacement: Float64Array,
  a: readonly number[],
  b: readonly number[],
  radius = Infinity
) {
  let best: (Hit & { a: number; b: number }) | undefined;
  for (const i of a)
    for (const j of b) {
      const controls = pairControls(m, displacement, i, j);
      const limit = best?.distance ?? radius;
      if (clear(controls, limit)) continue;
      const hit = pairFoot(controls);
      if (hit.distance < limit) best = { ...hit, a: i, b: j };
    }
  return best;
}

/** Cartesian interval test on spatial or swept controls. */
export function clear(p: V[], radius: number) {
  return xyz.some((k) => p.every((q) => q[k]! >= radius) || p.every((q) => q[k]! <= -radius));
}

/** Nearest pair of centerline locations on two selected sets of spans. */
export function closestAncfCablePair(
  m: Model,
  first: readonly number[],
  second: readonly number[]
) {
  const a = subset(first, m.elements.length),
    b = subset(second, m.elements.length);
  const hit = nearerPair(m, m.displacement, a, b)!;
  const element = m.elements[hit.a]!;
  const x = xyz.map((k) => m.rest[element.dofs[k]!]! + m.displacement[element.dofs[k]!]!);
  const offset = sample(controls(m, m.displacement, element, x), hit.t).value;
  const position = xyz.map((k) => x[k]! + offset[k]!);
  return {
    a: { element: hit.a, parameter: hit.t, position },
    b: { element: hit.b, parameter: hit.u, position: xyz.map((k) => position[k]! + hit.delta[k]!) },
    distance: hit.distance,
  };
}
