import { beamDifferential, type Vector } from './beam-differential';
import type { SplineShape, SplineSpan } from './spline-geometry';
import { InvalidDeformation } from './nonlinear';

export type Differential = ReturnType<typeof beamDifferential>;
export type SplineWorkspace = Map<number, Differential>;

// Scalar-only queries, first derivatives for the native moment distribution,
// or full second variations for variational moments.
export function differential(work: SplineWorkspace, n = 0) {
  let ops = work.get(n);
  if (!ops) {
    ops = beamDifferential(Math.abs(n), n > 0, true);
    work.set(n, ops);
  }
  ops.reset();
  return ops;
}

/** Quaternion operations on element-local first and second variations. */
export function quaternionDifferential(D: Differential, ambiguity: string) {
  const { variable, unary, linear, product, combine, scale, dot, cross } = D;
  const V = (x: number[]) => x.map((v) => variable(v));
  const conjugate = (a: Vector) => [a[0]!, ...scale(a.slice(1), variable(-1))];
  function multiply(a: Vector, b: Vector) {
    const u = a.slice(1),
      v = b.slice(1);
    return [
      linear(product(a[0]!, b[0]!), dot(u, v), -1),
      ...combine(combine(scale(u, b[0]!), scale(v, a[0]!)), cross(u, v)),
    ];
  }
  function log(a: Vector, b: Vector) {
    const q = multiply(conjugate(a), b);
    const w = q[0]!,
      c = Math.abs(w[0]!),
      sign = Math.sign(w[0]!);
    if (!(c > 1e-7)) throw new InvalidDeformation(ambiguity);
    // The principal SO(3) logarithm is 2 acos(c) / sqrt(1-c²) times
    // the imaginary part of the hemisphere-corrected quaternion.
    const u = 1 - c;
    let f: number, g: number, h: number;
    if (u < 1e-3) {
      f = 1 + u * (1 / 3 + u * (2 / 15 + u * (2 / 35 + (u * 8) / 315)));
      g = -(1 / 3 + u * (4 / 15 + u * (6 / 35 + (u * 32) / 315)));
      h = 4 / 15 + u * (12 / 35 + (u * 96) / 315);
    } else {
      const s = 1 - c * c;
      f = Math.acos(c) / Math.sqrt(s);
      g = (c * f - 1) / s;
      h = ((1 + 2 * c * c) * f - 3 * c) / (s * s);
    }
    return scale(q.slice(1), unary(w, 2 * sign * f, 2 * g, 2 * sign * h));
  }

  return { V, conjugate, multiply, log };
}

export function splineFrame(
  D: Differential,
  span: SplineSpan,
  axes: number[][],
  rotations: number[][],
  vary: boolean | 'rotations' = false
) {
  const { variable, combine, scale, dot, values, orientationJet } = D;
  const { V, conjugate, multiply, log } = quaternionDifferential(
    D,
    'Ambiguous half-turn between spline directors'
  );
  const { rotate, exp } = sectionRotations(D);

  const controls = rotations.map((v, i) =>
    vary ? orientationJet(v, vary === 'rotations' ? 3 * i : 6 * i + 3) : V(v)
  );
  const basis = axes.map(V);
  const cumulative = span.rotationRule === 'cumulative';
  const increments = controls.slice(1).map((q, i) => log(controls[cumulative ? i : 0]!, q));

  function frame({ basis: N, gradient: G }: SplineShape) {
    let q = controls[0]!,
      k = V([0, 0, 0]);
    if (cumulative) {
      // Each increment is a fixed-axis exponential with angle scaled
      // by the tail sum of the basis. Transport the partial body-frame
      // derivative through that increment before adding its own spin.
      for (const [j, a] of increments.entries()) {
        let c = 0,
          d = 0;
        for (let i = j + 1; i < N.length; i++) {
          c += N[i]!;
          d += G[i]!;
        }
        const b = exp(scale(a, variable(c)));
        q = multiply(q, b);
        k = combine(rotate(conjugate(b), k), a, d);
      }
    } else {
      // Span-relative rotation interpolation and section-relative
      // difference quotient used for the native comparison.
      let a = V([0, 0, 0]);
      for (const [j, v] of increments.entries()) a = combine(a, v, N[j + 1]!);
      q = multiply(q, exp(a));
      for (const [i, v] of controls.entries()) k = combine(k, log(q, v), G[i]!);
    }
    return {
      q,
      axes: basis.map((axis) => rotate(q, axis)),
      curvature: basis.map((axis) => dot(k, axis)),
    };
  }
  return { frame, localRotations: increments.map(values) };
}

export function sectionRotations(D: Differential) {
  const { dot, scale, combine, cross, unary } = D;
  function rotate(q: Vector, a: Vector) {
    const u = q.slice(1),
      b = cross(u, a);
    return combine(a, combine(scale(b, q[0]!), cross(u, b)), 2);
  }
  function exp(a: Vector) {
    const z = dot(a, a),
      x = z[0]!,
      t = Math.sqrt(x);
    const c = Math.cos(t / 2);
    let s: number, g: number, h: number;
    if (x < 1e-2) {
      s = 0.5 + x * (-1 / 48 + x * (1 / 3840 + x * (-1 / 645120 + x / 185794560)));
      g = -1 / 48 + x * (2 / 3840 + x * (-3 / 645120 + (x * 4) / 185794560));
      h = 2 / 3840 + x * (-6 / 645120 + (x * 12) / 185794560);
    } else {
      s = Math.sin(t / 2) / t;
      g = (0.5 * c - s) / (2 * x);
      h = (-s / 8 - 3 * g) / (2 * x);
    }
    return [unary(z, c, -s / 4, -g / 4), ...scale(a, unary(z, s, g, h))];
  }

  return { rotate, exp };
}
