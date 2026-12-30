/** A banded implicit solve for an ordered strip of six-axis web bushings. */
import type { Row, SolverBody } from './solver';
import { add, cross, dot, length, scale, sub } from '../collision/vector';

export interface WebGeometry {
  readonly entering?: { a: number[]; b: number[] };
  readonly dt: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly armA: number[];
  readonly armB: number[];
}

/** Correct the entering Jacobian for the displacement and velocity of
 * the rotating material points at the end of the step. A small error in
 * tangential speed can dominate a highly viscous web's material load. */
function motion({ a, b, web }: Row) {
  if (!web) return;
  const { dt, stiffness, damping, armA, armB } = web;
  const turn = (w: number[], r: number[]) => {
    const x = scale(w, dt),
      theta = length(x);
    const tangent = cross(x, r);
    if (theta === 0) return tangent;
    return add(
      scale(tangent, Math.sin(theta) / theta),
      scale(cross(x, tangent), 2 * (Math.sin(theta / 2) / theta) ** 2)
    );
  };
  // Stay with the stable entering linearization for coarse angular steps.
  if (dt * Math.max(length(a.w), length(b.w)) > 0.25) return;
  const dv = sub(b.v, a.v);
  if (web.entering) {
    // The linearized integrator differentiates viscous load with respect to
    // the moving points at the entering rates, in the solved direction.
    const wa = web.entering.a,
      wb = web.entering.b;
    const rate = sub(cross(sub(wb, wa), cross(b.w, armB)), cross(wa, dv));
    const gap = sub(add(sub(b.position, a.position), armB), armA);
    return scale(add(scale(rate, damping), scale(cross(a.w, gap), stiffness)), dt);
  }
  const da = turn(a.w, armA),
    db = turn(b.w, armB);
  const rate = sub(cross(sub(b.w, a.w), db), scale(cross(a.w, dv), dt));
  const relative = sub(cross(b.w, armB), cross(a.w, add(sub(b.position, a.position), armB)));
  const offset = sub(sub(db, da), scale(relative, dt));
  return add(scale(rate, damping), scale(offset, stiffness));
}

type Inertia = (body: SolverBody, torque: number[]) => number[];
type Profile = { first: number; values: Float64Array };
const axes = 6;

/** Factor the normalized Delassus matrix including backward-Euler compliance.
 * Each pin sees only its two neighbors. On a closed belt the final six rows
 * also see the first pin, so we retain their fill across the strip. */
function factor(rows: Row[], start: number, count: number, inverse: Inertia) {
  const profile: Profile[] = [];
  const scale = new Float64Array(count);
  const closing = rows[start]!.a === rows[start + count - 1]!.b;
  for (let i = 0; i < count; i++) {
    const r = rows[start + i]!;
    const weight = Math.sqrt(r.mass);
    scale[i] = weight;
    const first = closing && i >= count - axes ? 0 : Math.max(0, i - (i % axes) - axes);
    const values = new Float64Array(i + 1 - first);
    const a = inverse(r.a, r.angularA),
      b = inverse(r.b, r.angularB);
    for (let j = first; j <= i; j++) {
      let value = 1;
      if (i !== j) {
        const q = rows[start + j]!;
        const part = (body: SolverBody, w: number[]) => {
          if (q.a !== body && q.b !== body) return 0;
          const lin = body.locked
            ? r.linear.reduce((s, x, k) => s + (body.locked![k] ? 0 : x * q.linear[k]!), 0)
            : dot(r.linear, q.linear);
          const spin = dot(w, q.a === body ? q.angularA : q.angularB);
          return (q.a === body ? -1 : 1) * (body.inverseMass * lin + spin);
        };
        value = weight * scale[j]! * (part(r.b, b) - part(r.a, a));
      }
      const q = i === j ? { first, values } : profile[j]!;
      for (let k = Math.max(first, q.first); k < j; k++)
        value -= values[k - first]! * q.values[k - q.first]!;
      if (i === j) {
        if (!(value > 1e-13)) return;
        values[i - first] = Math.sqrt(value);
      } else values[j - first] = value / q.values[j - q.first]!;
    }
    profile.push({ first, values });
  }
  return { profile, scale };
}

/** Compile after island partitioning, so workers transfer row tags only.
 * The factors depend on the moving anchors, locks and inertia for this step. */
export function webBlock(rows: Row[], start: number, inverse: Inertia) {
  const seen = new Set<SolverBody>();
  let end = start;
  while (rows[end]?.web && (end === start || rows[end - 1]!.b === rows[end]!.a)) {
    const pin = rows[end]!;
    if (seen.has(pin.a)) break;
    seen.add(pin.a);
    if (seen.has(pin.b) && pin.b !== rows[start]!.a) break;
    end += axes;
  }
  const count = end - start;
  const factors = factor(rows, start, count, inverse);
  if (!factors) return { end };
  const { profile, scale } = factors;
  const x = new Float64Array(count);
  let firstSweep = true;
  return {
    end,
    solve(speed: (r: Row) => number, impulse: (r: Row, d: number) => void) {
      let adjustment: number[] | undefined;
      for (let i = 0; i < count; i++) {
        const row = rows[start + i]!,
          { first, values } = profile[i]!;
        if (row.web && !firstSweep) adjustment = motion(row);
        const correction = adjustment?.[i % axes] ?? 0;
        let v = scale[i]! * (row.target - correction - speed(row) - row.softness! * row.impulse);
        for (let j = first; j < i; j++) v -= values[j - first]! * x[j]!;
        x[i] = v / values[i - first]!;
      }
      for (let i = count - 1; i >= 0; i--) {
        const { first, values } = profile[i]!;
        const v = x[i]! / values[i - first]!;
        for (let j = first; j < i; j++) x[j] = x[j]! - values[j - first]! * v;
        const d = scale[i]! * v,
          row = rows[start + i]!,
          total = row.impulse + d;
        // A replaced motor may introduce finite bounds. Fall back to scalar
        // projection for this sweep before modifying any velocity or impulse.
        if (
          !Number.isFinite(total) ||
          total < (row.lower ?? -Infinity) ||
          total > (row.upper ?? Infinity)
        )
          return false;
        x[i] = d;
      }
      for (let i = 0; i < count; i++) {
        const row = rows[start + i]!,
          d = x[i]!;
        row.impulse += d;
        impulse(row, d);
      }
      firstSweep = false;
      return true;
    },
  };
}
