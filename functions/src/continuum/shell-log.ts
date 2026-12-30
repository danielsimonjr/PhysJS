// Finite rotations on a Reissner panel. The logarithms are taken in one
// moving frame. Both the strain and its virtual work can be differentiated
// without numerical perturbations of the nodal pose.
import {
  quaternionFromRotationMatrix,
  quaternionMultiply,
  quaternionConjugate,
} from '@danielsimonjr/mathts-functions';
import type { Jet, Vector } from './beam-differential';
import {
  differential,
  quaternionDifferential,
  sectionRotations,
  type Differential,
  type SplineWorkspace,
} from './spline-rotation';
import type { Facet } from './shell';
import { InvalidDeformation } from './nonlinear';

const xyz = [0, 1, 2],
  basis = xyz.map((i) => xyz.map((j) => Number(i === j)));
const weights = [0.25, 0.25, 0.25, 0.25];
const ambiguity = 'Ambiguous Reissner half-turn. Refine the panel.';

// The native mean frame projects the arithmetic mean of the four
// rotation matrices with an inverse Rodrigues map. A nonorthogonal
// argument makes this different from a normalized quaternion mean.
// Differentiate the selected local branch in all twelve rotation DOFs.
function projectedMean(q: number[][], vary: boolean, work: SplineWorkspace) {
  const D = differential(work, vary ? -12 : 0);
  const { variable, linear, product, scale, dot, combine, inverseLength, values } = D;
  const { V } = quaternionDifferential(D, ambiguity);
  const { rotate, exp } = sectionRotations(D);
  const nodes = q.map((a, i) => (vary ? D.orientationJet(a, 3 * i) : V(a)));
  const sum = (a: Vector[]) => a.reduce((b, v) => combine(b, v, 0.25), V([0, 0, 0]));
  const columns = basis.map((e) => sum(nodes.map((v) => rotate(v, V(e)))));
  const c = columns.reduce((v, x, i) => linear(v, x[i]!, 0.5), variable(-0.5));
  const skew = scale(
    xyz.map((i) => {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      return linear(columns[j]![k]!, columns[k]![j]!, -1);
    }),
    variable(0.5)
  );
  const angle = (s: Jet) => {
    const x = c[0]!,
      y = s[0]!,
      r = x * x + y * y;
    if (!(r > 1e-20)) throw new InvalidDeformation('Singular average Reissner frame');
    const a = variable(Math.atan2(y, x));
    for (let i = 1; i < a.length; i++) a[i] = (x * s[i]! - y * c[i]!) / r;
    return a;
  };
  let vector: Vector;
  if (c[0]! > 0) {
    const mag2 = dot(skew, skew);
    if (mag2[0]! <= 1e-24) vector = skew;
    else {
      const t = angle(product(mag2, inverseLength(mag2)));
      const x = t[0]!,
        y = Math.sin(x);
      const factor = x < 1e-5 ? 1 + (x * x) / 6 : x / y;
      const derivative = x < 1e-5 ? x / 3 : (1 - factor * Math.cos(x)) / y;
      vector = scale(skew, D.unary(t, factor, derivative, 0));
    }
  } else {
    // The symmetric part provides the stable axis near a half-turn.
    const j = xyz.reduce((a, i) => (columns[i]![i]![0]! > columns[a]![a]![0]! ? i : a));
    const H = xyz.map((i) =>
      i === j
        ? linear(columns[i]![i]!, c, -1)
        : product(variable(0.5), linear(columns[j]![i]!, columns[i]![j]!))
    );
    const h = product(H[j]!, linear(variable(1), c, -1));
    if (!(h[0]! > 1e-20)) throw new InvalidDeformation('Singular average Reissner frame');
    const axis = scale(H, inverseLength(h));
    vector = scale(axis, angle(dot(axis, skew)));
  }
  const mean = exp(vector),
    value = values(mean),
    inverse = quaternionConjugate(value);
  // The left angular increment of the reference frame for each physical
  // left rotation is twice the imaginary part of dQ Q^-1.
  const jacobian = Array.from({ length: vary ? 12 : 0 }, (_, i) =>
    quaternionMultiply(
      mean.map((v) => v[1 + i]!),
      inverse
    )
      .slice(1)
      .map((x) => 2 * x)
  );
  return { value, jacobian };
}

// Right Jacobian of SO(3). Its polynomial coefficients are smooth in
// the squared angle at the origin, including both differentiated orders.
function curvature(D: Differential, w: Vector) {
  const { unary, dot, cross, combine, scale } = D;
  const z = dot(w, w),
    x = z[0]!;
  let f: Jet, g: Jet;
  if (x < 0.01) {
    const series = (a: number, b: number, c: number, d: number, e: number) =>
      unary(
        z,
        a + x * (b + x * (c + x * (d + x * e))),
        b + x * (2 * c + x * (3 * d + x * 4 * e)),
        2 * c + x * (6 * d + x * 12 * e)
      );
    f = series(0.5, -1 / 24, 1 / 720, -1 / 40320, 1 / 3628800);
    g = series(1 / 6, -1 / 120, 1 / 5040, -1 / 362880, 1 / 39916800);
  } else {
    const t = Math.sqrt(x),
      c = Math.cos(t),
      s = Math.sin(t) / t;
    const ds = (c - s) / (2 * x),
      dds = (-0.5 * s - 3 * ds) / (2 * x);
    const a = (1 - c) / x,
      b = (1 - s) / x,
      da = (0.5 * s - a) / x,
      db = (-ds - b) / x;
    f = unary(z, a, da, (0.5 * ds - 2 * da) / x);
    g = unary(z, b, db, (-dds - 2 * db) / x);
  }
  return (dw: Vector) => {
    const a = cross(w, dw);
    return combine(combine(dw, scale(a, f), -1), scale(cross(w, a), g));
  };
}

// Native virtual work freezes the average during a virtual rotation.
// Actual increments move it. Keep the first 12 partials for work, and
// contract three independent mean rotations into the actual derivatives
// and the generally nonsymmetric derivative of each virtual partial.
export const actualOffset = 13,
  mixedOffset = 25;
function contract(x: Jet, chart: number[][]) {
  const out = new Float64Array(mixedOffset + 144);
  out.set(x.subarray(0, 13));
  const H = (i: number, j: number) =>
    x[16 + (Math.max(i, j) * (Math.max(i, j) + 1)) / 2 + Math.min(i, j)]!;
  for (let j = 0; j < 12; j++) {
    const a = chart[j]!;
    out[actualOffset + j] = x[j + 1]! + a[0]! * x[13]! + a[1]! * x[14]! + a[2]! * x[15]!;
    for (let i = 0; i < 12; i++)
      out[mixedOffset + 12 * i + j] =
        H(i, j) + a[0]! * H(i, 12) + a[1]! * H(i, 13) + a[2]! * H(i, 14);
  }
  return out;
}

function interpolator(work: SplineWorkspace, q: number[][], native: boolean, vary: boolean) {
  const projected = native ? projectedMean(q, vary, work) : undefined;
  const D = differential(work, vary ? (native ? 15 : 12) : 0);
  const { variable, scale, linear, combine, orientationJet } = D;
  const { V, conjugate, multiply, log } = quaternionDifferential(D, ambiguity);
  const { exp } = sectionRotations(D);
  const blend = (a: Vector[], w: number[]) =>
    a.reduce((r, v, i) => combine(r, v, w[i]!), V(a[0]!.map(() => 0)));
  const nodes = q.map((v, i) => (vary ? orientationJet(v, 3 * i) : V(v)));
  let center: Vector;
  if (projected) center = vary ? orientationJet(projected.value, 12) : V(projected.value);
  else {
    const average = blend(nodes, weights);
    const norm = average.reduce((s, v) => linear(s, D.product(v, v)), variable(0));
    center = scale(average, D.inverseLength(norm));
  }
  const logs = nodes.map((node) => log(center, node));
  const mark = D.mark();
  return (n: number[]) => {
    D.reset(mark);
    const w = blend(logs, n);
    const rotation = multiply(center, exp(w));
    const derivative = curvature(D, w);
    return {
      rotation,
      inverse: conjugate(rotation),
      chart: projected?.jacobian,
      gradient: (dx: number[]) => derivative(blend(logs, dx)),
    };
  };
}

export function logarithmicShell(
  section: Facet,
  rotations: number[][],
  reference: number[][] | undefined,
  native: boolean,
  work: SplineWorkspace
) {
  // The native corner order reverses both in-plane axes. Use its
  // absolute material frames for the orientation-dependent mean.
  const base = quaternionFromRotationMatrix(
    xyz.map((k) => [-section.x[k]!, -section.y[k]!, section.z[k]!])
  );
  const rest = rotations.map((_, i) =>
    reference ? quaternionMultiply(reference[i]!, base) : base
  );
  const q = rotations.map((v, i) => quaternionMultiply(v, rest[i]!));
  for (const [i, v] of q.entries()) {
    for (let j = 0; j < i; j++) {
      const dot = v.reduce((s, x, k) => s + x * q[j]![k]!, 0);
      if (!j && dot < 0) for (let k = 0; k < 4; k++) v[k] = -v[k]!;
      if ((j ? dot : Math.abs(dot)) <= 1e-7) throw new InvalidDeformation(ambiguity);
    }
  }
  const D = differential(work, native ? 15 : 12);
  const neutral = interpolator(work, rest, native, false);
  const current = interpolator(work, q, native, true);
  const { V, multiply } = quaternionDifferential(D, ambiguity);
  const { rotate } = sectionRotations(D);
  const constant = (v: Vector) => V(D.values(v));
  return (n: number[]) => {
    const initial = neutral(n),
      pose = current(n);
    const relative = multiply(pose.rotation, constant(initial.inverse));
    const encode = (v: Vector) => (pose.chart ? v.map((x) => contract(x, pose.chart!)) : v);
    return {
      rotated: (axis: number[]) => encode(rotate(relative, V(axis))),
      gradient: (dx: number[]) => {
        const change = D.combine(pose.gradient(dx), constant(initial.gradient(dx)), -1);
        return encode(rotate(constant(initial.rotation), change));
      },
    };
  };
}
