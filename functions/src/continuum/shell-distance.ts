/** Distance to a moving bilinear panel. All corners are relative to the sample
 * point so large world translations do not affect the stationary equations. */
import { InvalidDeformation } from './nonlinear';
import { weighted } from './shell-reference';

type V = number[];
const xyz = [0, 1, 2];
export function inner(x: V, y: V) {
  return x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]!;
}
const add = (x: V, y: V, k = 1) => xyz.map((i) => x[i]! + k * y[i]!);
const length = (v: V) => Math.hypot(v[0]!, v[1]!, v[2]!);
function value(p: V, x: number) {
  let y = 0;
  for (let j = p.length - 1; j >= 0; j--) y = y * x + p[j]!;
  return y;
}
// Partition at the derivative's roots. Each open interval contains at most
// one sign-changing root. Also test stationary roots of even multiplicity.
/** Real roots of a small polynomial on the open unit interval. */
export function roots(coefficients: V): V {
  let degree = coefficients.length - 1;
  const scale = Math.max(...coefficients.map(Math.abs));
  const tol = 64 * Number.EPSILON * scale;
  while (degree > 0 && Math.abs(coefficients[degree]!) <= tol) degree--;
  if (!degree) return [];
  if (degree === 1) {
    const x = -coefficients[0]! / coefficients[1]!;
    return x > 0 && x < 1 ? [x] : [];
  }
  const derivative = coefficients.slice(1, degree + 1).map((a, k) => (k + 1) * a);
  const result: number[] = [];
  let left = 0,
    lo = value(coefficients, 0);
  for (const right of [...roots(derivative), 1]) {
    const hi = value(coefficients, right);
    if ((lo < 0 && hi > 0) || (lo > 0 && hi < 0)) {
      let a = left,
        b = right;
      for (let i = 0; i < 52; i++) {
        const m = (a + b) / 2,
          f = value(coefficients, m);
        if (f === 0) {
          a = m;
          b = m;
          break;
        }
        if ((f > 0 && lo > 0) || (f < 0 && lo < 0)) a = m;
        else b = m;
      }
      result.push((a + b) / 2);
    }
    if (right < 1 && Math.abs(hi) <= tol) result.push(right);
    left = right;
    lo = hi;
  }
  return result;
}

export interface PanelFoot {
  /** Independent tangent directions for an optional piecewise linear patch. */
  linear?: { du: V; dv: V };
  u: number;
  v: number;
  weights: number[];
  /** Target minus sample, and unsigned distance in m. */
  delta: number[];
  distance: number;
}

/** Global minimum on a nondegenerate patch, including all edges and vertices. */
export function closestPanel(x: V[], projected?: PanelFoot[]): PanelFoot {
  const a = x[0]!,
    b = add(x[1]!, a, -1),
    c = add(x[3]!, a, -1),
    d = add(add(x[2]!, x[3]!, -1), b, -1);
  let best: PanelFoot | undefined;
  const clamp = (t: number) => Math.min(1, Math.max(0, t));
  function consider(u: number, v: number) {
    const weights = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
    const delta = weighted(weights, x),
      distance = length(delta);
    const item = { u, v, weights, delta, distance };
    projected?.push(item);
    if (!best || distance < best.distance) best = item;
  }
  for (const s of [0, 1]) {
    const ab = add(b, d, s),
      ac = add(c, d, s);
    consider(inner(ab, ab) ? clamp(-inner(add(a, c, s), ab) / inner(ab, ab)) : 0, s);
    consider(s, inner(ac, ac) ? clamp(-inner(add(a, b, s), ac) / inner(ac, ac)) : 0);
  }
  // For y = a + bu + cv + duv, minimize |y|² in u at each v.
  // u=A(v)/B(v), B=|b+dv|². After clearing B², y·y_v=0
  // is a polynomial of degree at most five. Test every feasible root.
  const A = [-inner(a, b), -inner(a, d) - inner(b, c), -inner(c, d)];
  const B = [inner(b, b), 2 * inner(b, d), inner(d, d)];
  const polynomial = new Array<number>(6).fill(0);
  for (let i = 0; i < 3; i++) {
    const p = xyz.map((k) => c[k]! * B[i]! + d[k]! * A[i]!);
    const t = inner(p, a),
      r = inner(p, b),
      s = inner(p, c),
      w = inner(p, d);
    for (let j = 0; j < 3; j++) {
      polynomial[i + j]! += t * B[j]! + r * A[j]!;
      polynomial[i + j + 1]! += s * B[j]! + w * A[j]!;
    }
  }
  for (const v of roots(polynomial)) {
    const u = value(A, v) / value(B, v);
    if (u > 0 && u < 1) consider(u, v);
  }
  if (!best || !Number.isFinite(best.distance))
    throw new InvalidDeformation('Invalid shell contact projection');
  return best;
}

/** Split along the second-to-fourth corner diagonal. Each triangle has
 * a planar interior and three segments, including the shared diagonal.
 * A tie contributes once. Report parent natural coordinates in [0,1].
 * Set face to restrict the search to ABD (0) or CDB (1). */
export function closestTriangles(x: V[], projected?: PanelFoot[], face?: 0 | 1): PanelFoot {
  const zero = [0, 0, 0, 0];
  const direction = (i: number, j: number) => zero.map((_, k) => (k === i ? -1 : k === j ? 1 : 0));
  let best: PanelFoot | undefined;
  function candidate(weights: V, du: V, dv: V) {
    const delta = weighted(weights, x),
      distance = length(delta);
    const item = {
      weights,
      delta,
      distance,
      linear: { du, dv },
      u: weights[1]! + weights[2]!,
      v: weights[2]! + weights[3]!,
    };
    projected?.push(item);
    if (!best || distance < best.distance) best = item;
  }
  for (const [i, j, k] of [
    [0, 1, 3],
    [2, 3, 1],
  ] as const) {
    if (face !== undefined && i !== 2 * face) continue;
    const origin = x[i]!,
      du = direction(i, j),
      dv = direction(i, k);
    const a = weighted(du, x),
      b = weighted(dv, x);
    const aa = inner(a, a),
      bb = inner(b, b),
      ab = inner(a, b),
      det = aa * bb - ab * ab;
    if (!(det > 1e-14 * aa * bb)) {
      if (projected) continue; // The axis projection may collapse a valid triangle onto a line.
      throw new InvalidDeformation('Degenerate shell contact triangle');
    }
    const da = -inner(a, origin),
      db = -inner(b, origin);
    const r = (bb * da - ab * db) / det,
      t = (aa * db - ab * da) / det;
    if (r > 0 && t > 0 && r + t < 1) {
      candidate(
        zero.map((_, l) => (l === i ? 1 - r - t : l === j ? r : l === k ? t : 0)),
        du,
        dv
      );
    }
  }
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [1, 3],
  ] as const) {
    if (face !== undefined && (i === 2 - 2 * face || j === 2 - 2 * face)) continue;
    const directionAlong = direction(i, j),
      a = weighted(directionAlong, x);
    const t = inner(a, a) ? Math.min(1, Math.max(0, -inner(a, x[i]!) / inner(a, a))) : 0;
    candidate(
      zero.map((_, l) => (l === i ? 1 - t : l === j ? t : 0)),
      t > 0 && t < 1 ? directionAlong : zero,
      zero
    );
  }
  if (!best || !Number.isFinite(best.distance))
    throw new InvalidDeformation('Invalid triangle projection');
  return best;
}

/** A failed clearance proof requires a shorter step. */
export class UnresolvedSweep extends InvalidDeformation {}

/** Common deviation of all controls from their linear path, expressed
 * in normalized time t in [0,1]. */
export interface SweepArc {
  /** Bound on |d²x/dt²| in metres over the entire interval. */
  acceleration: number;
  /** Correction to a chord midpoint at time t over an interval of width h. */
  correction: (t: number, h: number) => V;
}
// Relative control motion is linear except for an optional rotating probe.
// If the second derivative is bounded by A, the speed differs from the
// chord velocity by at most A/2. The chord misses the arc by at most Ah²/8.
// Both bounds pass to convex combinations of the surface control points.
export function checkPanelSweep(
  start: V[],
  end: V[],
  thickness: number,
  maxPenetration: number,
  project: (points: V[]) => Pick<PanelFoot, 'distance' | 'delta'> = closestPanel,
  surface: 'shell' | 'cable' = 'shell',
  arc?: SweepArc
) {
  const a = project(start),
    b = project(end);
  const limit = thickness * (1 - maxPenetration);
  const cutoff =
    Math.min(a.distance, b.distance) >= thickness * (1 - 1e-12)
      ? Math.max(limit, thickness * (1 - 1e-7))
      : limit;
  const speed =
    Math.max(...start.map((x, i) => length(add(x, end[i]!, -1)))) + (arc?.acceleration ?? 0) / 2;
  let budget = 1024;
  function check(
    x: V[],
    y: V[],
    p: typeof a,
    q: typeof b,
    travel: number,
    depth: number,
    t: number,
    width: number
  ) {
    if (Math.min(p.distance, q.distance) < cutoff)
      throw new UnresolvedSweep(
        'Unresolved swept ' + surface + ' contact. Reduce the step or increase stiffness.'
      );
    if (p.distance + q.distance - travel >= 2 * cutoff) return;
    const safe = cutoff + ((arc?.acceleration ?? 0) * width * width) / 8;
    for (const { delta, distance } of [p, q])
      if (
        x.every((v) => inner(v, delta) >= distance * safe) &&
        y.every((v) => inner(v, delta) >= distance * safe)
      )
        return;
    if (--budget < 0 || depth >= 40)
      throw new UnresolvedSweep('Indeterminate ' + surface + ' contact sweep. Reduce the step.');
    const mid = x.map((v, i) => v.map((z, k) => 0.5 * (z + y[i]![k]!)));
    if (arc) {
      const d = arc.correction(t, width);
      for (const v of mid) for (const k of xyz) v[k]! += d[k]!;
    }
    const h = project(mid);
    check(x, mid, p, h, travel / 2, depth + 1, t - width / 4, width / 2);
    check(mid, y, h, q, travel / 2, depth + 1, t + width / 4, width / 2);
  }
  check(start, end, a, b, speed, 0, 0.5, 1);
}
