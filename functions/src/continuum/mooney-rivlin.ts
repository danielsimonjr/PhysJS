/** Compressible two-invariant rubber with quadratic volume penalty. */
import { luFactor } from '@danielsimonjr/mathts-functions';
import { dot, type Vec } from '../collision/vector';
import { scalar } from './common';
import { InvalidDeformation } from './nonlinear';
import { combineEnhancement, type HexaEnhancement } from './hexa-enhancement';

/** Mooney–Rivlin material coefficients in Pa. */
export interface MooneyRivlinMaterial {
  readonly c10: number;
  readonly c01: number;
  readonly bulkModulus: number;
}
/** Point quantities for the material metric, including any enhanced strain. */
export interface MooneyRivlinResponse {
  /** sqrt(det C) for the material metric. May differ from det F with strain enhancement. */
  readonly materialJacobian: number;
  /** First and second invariants after removal of the volumetric stretch. */
  readonly firstIsochoric: number;
  readonly secondIsochoric: number;
  /** Energy per reference volume in J/m³. */
  readonly energyDensity: number;
  /** Second Piola–Kirchhoff stress in Pa. */
  readonly secondPiola: readonly Vec[];
}

/** Convert C10, C01 and bulk modulus in Pa to element fields for
 * material: 'mooney-rivlin'. The default bulk modulus follows Chrono 10. */
export function mooneyRivlin(c10: number, c01: number, bulkModulus?: number) {
  scalar('c10', c10, 'nonNegative');
  scalar('c01', c01, 'nonNegative');
  const mu = scalar('rubber shear modulus', 2 * (c10 + c01));
  const K = scalar('bulkModulus', bulkModulus === undefined ? 50 * mu : bulkModulus);
  const ratio = mu / K;
  const young = scalar('rubber Young modulus', mu * (9 / (3 + ratio)));
  const poisson = (1.5 - ratio) / (3 + ratio);
  if (!(poisson > -1 && poisson < 0.5)) throw new RangeError('Unresolved rubber compressibility');
  return { young, poisson, secondInvariantFraction: c01 / (c10 + c01) };
}

type Matrix = readonly Vec[];
const axes = [0, 1, 2];
const symmetric = (v: Vec) => [
  [v[0]!, v[3]!, v[4]!],
  [v[3]!, v[1]!, v[5]!],
  [v[4]!, v[5]!, v[2]!],
];
const pairs = [
  [0, 0],
  [1, 1],
  [2, 2],
  [0, 1],
  [0, 2],
  [1, 2],
] as const;
const product = (x: Vec, y: Vec) =>
  x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]! + x[3]! * y[3]! + x[4]! * y[4]! + x[5]! * y[5]!;
const unit = [1, 1, 1, 0, 0, 0];
const shear = (g: Matrix) => pairs.map(([i, j]) => g[i]![j]! * (i === j ? 1 : 2));
const metric = (f: Matrix, addition?: Matrix) =>
  pairs.map(([i, j]) => f.reduce((v, r) => v + r[i]! * r[j]!, 2 * (addition?.[i]![j] ?? 0)));
const variation = (f: Vec, g: Vec) =>
  pairs.map(([i, j]) => f[i]! * g[j]! + (i === j ? 0 : f[j]! * g[i]!));
function invariants(c: Vec) {
  const x = c[0]!,
    y = c[1]!,
    z = c[2]!,
    a = c[3]!,
    b = c[4]!,
    d = c[5]!;
  const minors = [
    y * z - d * d,
    x * z - b * b,
    x * y - a * a,
    b * d - a * z,
    a * d - b * y,
    a * b - d * x,
  ];
  return {
    I1: x + y + z,
    I2: minors[0]! + minors[1]! + minors[2]!,
    det: x * minors[0]! + a * minors[3]! + b * minors[4]!,
    minors,
  };
}
// Symmetric tensors use xx, yy, zz, xy, xz, yz. Strain variations use
// engineering shear so their pairing with stress is an ordinary dot product.
function law(m: MooneyRivlinMaterial, c: Vec) {
  const { I1, I2, det, minors } = invariants(c);
  if (!(det > 1e-24 && c[0]! > 0 && minors[2]! > 0 && Number.isFinite(det)))
    throw new InvalidDeformation('Mooney-Rivlin requires a positive definite material metric');
  const inv = minors.map((v) => v / det),
    A = symmetric(inv);
  const J = Math.sqrt(det),
    d = 1 / Math.cbrt(det),
    p = 2 * m.c10 * d,
    q = 2 * m.c01 * d * d,
    K = m.bulkModulus;
  // S = 2 ∂W/∂C = a I − q C + b C⁻¹.
  const a = p + q * I1,
    b = K * J * (J - 1) - (p * I1 + 2 * q * I2) / 3;
  const S = c.map((v, k) => a * unit[k]! - q * v + b * inv[k]!);
  // Differentiate the full stress, including both isochoric rescalings
  // and d(C⁻¹) = −C⁻¹ dC C⁻¹. e is the engineering form of dE = dC/2.
  function derivative(e: Vec) {
    const trace = 2 * (e[0]! + e[1]! + e[2]!);
    const dI2 = I1 * trace - 2 * product(c, e);
    const logDet = 2 * product(inv, e);
    const da = q * trace - ((p + 2 * q * I1) * logDet) / 3;
    const db =
      0.5 * K * J * (2 * J - 1) * logDet -
      (p * (trace - (I1 * logDet) / 3) + 2 * q * (dI2 - (2 * I2 * logDet) / 3)) / 3;
    const h = A.map((row) => [
      2 * row[0]! * e[0]! + row[1]! * e[3]! + row[2]! * e[4]!,
      row[0]! * e[3]! + 2 * row[1]! * e[1]! + row[2]! * e[5]!,
      row[0]! * e[4]! + row[1]! * e[5]! + 2 * row[2]! * e[2]!,
    ]);
    return pairs.map(
      ([i, j], k) =>
        da * unit[k]! +
        q * ((2 * logDet * c[k]!) / 3 - (i === j ? 2 : 1) * e[k]!) +
        db * inv[k]! -
        b * (h[i]![0]! * A[j]![0]! + h[i]![1]! * A[j]![1]! + h[i]![2]! * A[j]![2]!)
    );
  }
  function report(): MooneyRivlinResponse {
    const firstIsochoric = d * I1,
      secondIsochoric = d * d * I2;
    let deviatoric = m.c10 * (firstIsochoric - 3) + m.c01 * (secondIsochoric - 3);
    // For U = Cbar − I, det(I+U)=1 implies tr U = −I₂(U) − det U.
    // This avoids subtracting two near-equal numbers at the unstressed state.
    if (firstIsochoric < 3.01) {
      const u = invariants(c.map((v, i) => d * v - unit[i]!));
      deviatoric = -(m.c10 + m.c01) * u.I2 - (m.c10 + 2 * m.c01) * u.det;
    }
    return {
      materialJacobian: J,
      firstIsochoric,
      secondIsochoric,
      energyDensity: deviatoric + 0.5 * K * (J - 1) ** 2,
      secondPiola: symmetric(S),
    };
  }
  return { S, derivative, report };
}

/** Nominal stress and compatible tangent for one station with fixed local modes. */
export function rubberPoint(
  m: MooneyRivlinMaterial,
  f: Matrix,
  gradients: Matrix,
  addition?: Matrix,
  assemble = false
) {
  const state = law(m, metric(f, addition)),
    rubber = state.report();
  const second = rubber.secondPiola;
  const piola = f.map((row) => second.map((v) => dot(row, v)));
  const B = assemble ? gradients.map((g) => f.map((row) => variation(row, g))) : [];
  const CB = B.map((cols) => cols.map(state.derivative));
  const SG = assemble ? gradients.map((g) => second.map((row) => dot(row, g))) : [];
  const block = (a: number, b: number) => {
    const geometric = dot(gradients[a]!, SG[b]!);
    return axes.map((i) =>
      axes.map((j) => product(B[a]![i]!, CB[b]![j]!) + (i === j ? geometric : 0))
    );
  };
  return { rubber, piola, block };
}

// The local strain Hessian can be indefinite in dilatation. Use scaled
// pivoted solves for stationary modes, with a bounded residual line search.
function factor(H: number[][]) {
  const { lu, piv } = luFactor(H);
  // H has been equilibrated by the square roots of its initial diagonal.
  // Reject a numerically unresolved mode even at a stationary configuration.
  const threshold = 256 * Number.EPSILON * Math.max(1, ...H.flat().map(Math.abs));
  if (lu.some((row, i) => !(Math.abs(row[i]!) > threshold)))
    throw new InvalidDeformation('Singular Mooney-Rivlin enhancement tangent');
  // Apply the same LAPACK-style pivot sequence and triangular factors to
  // each right-hand side. The final solve uses one column per corner DOF.
  return (rhs: Vec) => {
    const x = Array.from(rhs);
    for (const [i, j] of piv.entries()) [x[i], x[j]] = [x[j]!, x[i]!];
    for (let i = 0; i < x.length; i++) for (let j = 0; j < i; j++) x[i]! -= lu[i]![j]! * x[j]!;
    for (let i = x.length - 1; i >= 0; i--) {
      for (let j = i + 1; j < x.length; j++) x[i]! -= lu[i]![j]! * x[j]!;
      x[i]! /= lu[i]![i]!;
    }
    if (!x.every(Number.isFinite))
      throw new InvalidDeformation('Nonfinite Mooney-Rivlin enhancement solution');
    return x;
  };
}

export function condenseRubber(
  system: HexaEnhancement,
  u: Matrix,
  m: MooneyRivlinMaterial,
  tangent: boolean
) {
  const { d, stations } = system;
  const data = stations.map(({ sample, strain }) => {
    const f = axes.map((i) =>
      axes.map((j) =>
        u.reduce((s, r, a) => s + (r[i]! - u[0]![i]!) * sample.gradients[a]![j]!, i === j ? 1 : 0)
      )
    );
    const G = strain.map((g, i) => shear(g).map((v) => v / d[i]!));
    return { c: metric(f), f, G, sample };
  });
  const zeros = () => d.map(() => 0);
  function evaluate(x: number[]) {
    const r = zeros(),
      H = d.map(zeros);
    const points = data.map(({ c, f, G, sample }) => {
      const C = c.map((v, k) => G.reduce((w, g, i) => w + x[i]! * g[k]! * (k < 3 ? 2 : 1), v));
      const state = law(m, C);
      const CG = G.map((g) => state.derivative(g).map((v) => v * sample.volume));
      for (const [i, g] of G.entries()) {
        r[i]! += sample.volume * product(g, state.S);
        for (let j = 0; j <= i; j++) {
          const v = product(g, CG[j]!);
          H[i]![j]! += v;
          if (i !== j) H[j]![i]! += v;
        }
      }
      return { f, sample, CG };
    });
    return { r, H, points, norm: Math.hypot(...r) };
  }
  let x = zeros(),
    a = evaluate(x);
  const scale = Math.hypot(...d);
  const tolerance = 32 * Number.EPSILON * scale;
  for (let step = 0; a.norm > tolerance; step++) {
    if (step === 32) throw new InvalidDeformation('Mooney-Rivlin enhancement iteration limit');
    const dx = factor(a.H)(a.r);
    let accepted = false;
    for (let t = 1; t >= 1 / 65536; t *= 0.5) {
      const y = x.map((v, i) => v - t * dx[i]!);
      try {
        const b = evaluate(y);
        if (b.norm <= (1 - 1e-4 * t) * a.norm) {
          x = y;
          a = b;
          accepted = true;
          break;
        }
      } catch (error) {
        if (!(error instanceof InvalidDeformation)) throw error;
      }
    }
    if (!accepted) throw new InvalidDeformation('Mooney-Rivlin enhancement line search failed');
  }
  if (!Number.isFinite(a.norm)) throw new InvalidDeformation('Nonfinite Mooney-Rivlin enhancement');
  const parameters = x.map((v, i) => v / d[i]!);
  const D = Array.from({ length: tangent ? 24 : 0 }, zeros);
  if (tangent)
    for (const { f, sample, CG } of a.points)
      for (const [node, g] of sample.gradients.entries())
        for (const i of axes) {
          const B = variation(f[i]!, g);
          const row = D[3 * node + i]!;
          for (const [k, c] of CG.entries()) row[k]! += product(B, c);
        }
  const solve = factor(a.H);
  const solved = D.map(solve);
  return {
    parameters,
    station: (k: number) => combineEnhancement(stations[k]!.strain, parameters),
    correction: (i: number, j: number) => 0.5 * (dot(D[i]!, solved[j]!) + dot(D[j]!, solved[i]!)),
  };
}
