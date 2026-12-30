/** Coupled mass response of rigid constraint blocks. */
import type { Row, SolverBody } from './solver';
import { dot } from '../collision/vector';

export type Inertia = (body: SolverBody, torque: number[]) => number[];
type Profile = { first: number; values: Float64Array };

/** Cross terms of J M^-1 J^T for one ordinary two-body row. */
function response(r: Row, inverse: Inertia) {
  const a = inverse(r.a, r.angularA),
    b = inverse(r.b, r.angularB);
  return (q: Row) => {
    const part = (body: SolverBody, w: number[]) => {
      if (q.a !== body && q.b !== body) return 0;
      const lin = body.locked
        ? r.linear.reduce((s, x, k) => s + (body.locked![k] ? 0 : x * q.linear[k]!), 0)
        : dot(r.linear, q.linear);
      const spin = dot(w, q.a === body ? q.angularA : q.angularB);
      return (q.a === body ? -1 : 1) * (body.inverseMass * lin + spin);
    };
    return part(r.b, b) - part(r.a, a);
  };
}

/** Normalize the compliance-augmented mass matrix to unit diagonal, then
 * factor using a lower Cholesky profile. A dependent set keeps scalar PGS. */
export function jointFactor(rows: Row[], inverse: Inertia, firstColumn: (i: number) => number) {
  const profile: Profile[] = [];
  const scale = new Float64Array(rows.length);
  for (const [i, r] of rows.entries()) {
    const weight = Math.sqrt(r.mass);
    if (!weight) return;
    scale[i] = weight;
    const first = firstColumn(i);
    const values = new Float64Array(i + 1 - first);
    const coupling = response(r, inverse);
    for (let j = first; j <= i; j++) {
      let value = i === j ? 1 : weight * scale[j]! * coupling(rows[j]!);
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
  return (x: Float64Array) => {
    for (let i = 0; i < profile.length; i++) {
      const { first, values } = profile[i]!;
      let v = scale[i]! * x[i]!;
      for (let j = first; j < i; j++) v -= values[j - first]! * x[j]!;
      x[i] = v / values[i - first]!;
    }
    for (let i = profile.length - 1; i >= 0; i--) {
      const { first, values } = profile[i]!;
      const v = x[i]! / values[i - first]!;
      for (let j = first; j < i; j++) x[j] = x[j]! - values[j - first]! * v;
      x[i] = scale[i]! * v;
    }
  };
}

/** Eliminate the free guide and bearing rows before projecting spring,
 * brake and stop bounds in their remaining degrees of freedom. */
export function idlerBlock(rows: Row[], start: number, inverse: Inertia) {
  let end = start;
  const id = rows[start]!.idler;
  while (end < rows.length && rows[end]!.idler === id) end++;
  const free: Row[] = [],
    bounded: Row[] = [],
    stops: Row[] = [];
  for (let i = start; i < end; i++) {
    const row = rows[i]!;
    if (row.coupled || !row.mass || end - start > 32) return { end };
    if (row.lower === undefined && row.upper === undefined) free.push(row);
    else if (row.lower === undefined || row.upper === undefined) stops.push(row);
    else bounded.push(row);
  }
  const factor = jointFactor(free, inverse, () => 0);
  if (!factor) return { end };
  const n = free.length,
    all = [...free, ...bounded, ...stops];
  const constrained: {
    row: Row;
    i: number;
    effects: Float64Array;
    correction: Float64Array;
    mobility: number;
  }[] = [];
  for (let i = n; i < all.length; i++) {
    const row = all[i]!;
    const coupling = response(row, inverse);
    const effects = Float64Array.from(all.slice(0, i), coupling);
    const correction = effects.slice(0, n);
    factor(correction);
    let mobility = 1 / row.mass;
    for (let j = 0; j < n; j++) mobility -= effects[j]! * correction[j]!;
    if (!(mobility * row.mass > 1e-12)) return { end };
    constrained.push({ row, i, effects, correction, mobility });
  }
  const x = new Float64Array(all.length);
  return {
    end,
    solve(speed: (r: Row) => number, impulse: (r: Row, d: number) => void) {
      const residual = (r: Row) => r.target - speed(r) - (r.softness ?? 0) * r.impulse;
      for (let j = 0; j < n; j++) x[j] = residual(all[j]!);
      factor(x);
      for (const { row, i, effects, correction, mobility } of constrained) {
        let v = residual(row);
        for (let j = 0; j < i; j++) v -= effects[j]! * x[j]!;
        const value = Math.max(
          row.lower ?? -Infinity,
          Math.min(row.upper ?? Infinity, row.impulse + v / mobility)
        );
        const d = value - row.impulse;
        x[i] = d;
        // A bounded impulse also changes the reactions at both supports.
        for (let j = 0; j < n; j++) x[j] = x[j]! - correction[j]! * d;
      }
      if (!x.every(Number.isFinite)) return false;
      for (let j = 0; j < all.length; j++) {
        const r = all[j]!,
          d = x[j]!;
        r.impulse += d;
        impulse(r, d);
      }
      return true;
    },
  };
}

/** A spatial revolute chain has five bilateral rows per pin. In a closed
 * planar belt the final pin's two tilt locks and its lateral translation
 * follow from every preceding pin. Retain the two independent closure
 * coordinates in the best-conditioned world plane. */
export function pinBlock(rows: Row[], start: number, inverse: Inertia) {
  const width = 5;
  let end = start;
  while (
    rows[end]?.trackPinAxis !== undefined &&
    (end === start || rows[end - 1]!.b === rows[end]!.a)
  )
    end += width;
  const closed = rows[start]!.a === rows[end - 1]!.b;
  const seam = end - start - width;
  const list = rows.slice(start, end);
  if (closed) {
    const drop = list[seam]!.trackPinAxis!;
    list.splice(seam + 3, 2);
    list.splice(seam + drop, 1);
  }
  if (list.some((r) => r.coupled || r.lower !== undefined || r.upper !== undefined || r.softness))
    return { end };
  const factor = jointFactor(list, inverse, (i) =>
    closed && i >= seam ? 0 : Math.max(0, i - (i % width) - width)
  );
  if (!factor) return { end };
  const x = new Float64Array(list.length);
  return {
    end,
    solve(speed: (r: Row) => number, impulse: (r: Row, d: number) => void) {
      for (let i = 0; i < list.length; i++) x[i] = list[i]!.target - speed(list[i]!);
      factor(x);
      if (!x.every(Number.isFinite)) return false;
      for (let i = 0; i < list.length; i++) {
        const r = list[i]!,
          d = x[i]!;
        r.impulse += d;
        impulse(r, d);
      }
      return true;
    },
  };
}
