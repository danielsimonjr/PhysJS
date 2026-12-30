/** Nine enhanced assumed strain modes, statically condensed per eight-node
 * brick. No extra global coordinates, inertia or persistent material state. */
import { choFactor, choSolve } from '@danielsimonjr/mathts-functions';
import { cross, dot, scale, unit, type Vec } from '../collision/vector';
import { scalar } from './common';
import { hexaJacobian, type HexaGeometry } from './hexahedron';

/** Keep the enhancement in fixed reference axes (patch-consistent) or
 * rotate the material axes with the local tangent frame as in Chrono 10. */
export type HexaStrainRule = 'eas9' | 'chrono-10';
/** Dimensionless mode parameters and the local symmetric tensor added to the
 * small strain or Green–Lagrange strain at the requested point. */
export interface HexaStrainResult {
  readonly parameters: readonly number[];
  readonly addition: readonly Vec[];
}
type Matrix = readonly Vec[];
type Sample = HexaGeometry['integration'][number];
const axes = [0, 1, 2];
const matrix = (entry: (i: number, j: number) => number) =>
  axes.map((i) => axes.map((j) => entry(i, j)));
// Each mode is a parent coordinate times a symmetric dyad of reciprocal
// reference directions. Shear entries use tensorial, not engineering, strain.
const modes = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
  [0, 1, 1],
  [2, 2, 2],
  [0, 2, 0],
  [0, 2, 2],
  [1, 2, 1],
  [1, 2, 2],
] as const;
function tangentFrame(J: Matrix) {
  const a = unit(J[0]!)!,
    c = unit(cross(J[0]!, J[1]!))!;
  return [a, cross(c, a), c];
}
function centerBasis(g: HexaGeometry, rule: HexaStrainRule) {
  const J = hexaJacobian(g, [0, 0, 0]),
    det = dot(J[0]!, cross(J[1]!, J[2]!));
  const normal = axes.map((i) => unit(cross(J[(i + 1) % 3]!, J[(i + 2) % 3]!))!);
  // The normalization is an invertible change of the local parameters. It
  // avoids poor conditioning from arbitrary axis length ratios.
  const frame = rule === 'chrono-10' ? tangentFrame(J) : undefined;
  const basis = frame ? normal.map((v) => frame.map((row) => dot(row, v))) : normal;
  return { basis, det, rule };
}
type Basis = ReturnType<typeof centerBasis>;
function tensors(g: HexaGeometry, b: Basis, x: Vec, weight: number) {
  const rotation = b.rule === 'chrono-10' ? tangentFrame(hexaJacobian(g, x)) : undefined;
  const axesAtPoint = rotation
    ? b.basis.map((v) => axes.map((i) => rotation.reduce((s, row, j) => s + row[i]! * v[j]!, 0)))
    : b.basis;
  return modes.map(([i, j, k]) => {
    const a = axesAtPoint[i]!,
      d = axesAtPoint[j]!;
    const factor = (0.5 * x[k]! * b.det) / weight;
    return matrix((r, s) => factor * (a[r]! * d[s]! + a[s]! * d[r]!));
  });
}
const product = (a: Matrix, b: Matrix) => dot(a[0]!, b[0]!) + dot(a[1]!, b[1]!) + dot(a[2]!, b[2]!);

/** Reference quadrature, weighted mode stresses and factored local stiffness.
 * All coefficients are immutable during Newton iterations. */
export function prepareEnhancement(
  g: HexaGeometry,
  rule: HexaStrainRule,
  lambda: number,
  mu: number
) {
  const basis = centerBasis(g, rule);
  const h = modes.map(() => modes.map(() => 0));
  const stations = g.integration.map((sample) => {
    const strain = tensors(g, basis, sample.coordinates, sample.volume);
    const weighted = strain.map((e) => {
      const p = lambda * (e[0]![0]! + e[1]![1]! + e[2]![2]!);
      return matrix((i, j) => sample.volume * (2 * mu * e[i]![j]! + (i === j ? p : 0)));
    });
    for (let i = 0; i < 9; i++)
      for (let j = 0; j <= i; j++) {
        const value = product(strain[i]!, weighted[j]!);
        h[i]![j]! += value;
        if (i !== j) h[j]![i]! += value;
      }
    return { sample, strain, weighted };
  });
  const d = h.map((row, i) => Math.sqrt(scalar('enhanced strain stiffness', row[i])));
  const factor = choFactor(
    h.map((row, i) => row.map((x, j) => x / d[i]! / d[j]!)),
    { lower: true }
  ).c;
  if (factor.some((row, i) => !(row[i]! > Math.sqrt(Number.EPSILON))))
    throw new RangeError('Singular enhanced strain modes');
  return { basis, stations, factor, d };
}
export type HexaEnhancement = ReturnType<typeof prepareEnhancement>;

export function combineEnhancement(strain: readonly Matrix[], parameters: Vec): HexaStrainResult {
  const addition = matrix((i, j) => strain.reduce((s, e, k) => s + e[i]![j]! * parameters[k]!, 0));
  return { parameters, addition };
}
export function enhancementAt(g: HexaGeometry, system: HexaEnhancement, x: Vec, parameters: Vec) {
  const J = hexaJacobian(g, x),
    volume = dot(J[0]!, cross(J[1]!, J[2]!));
  return combineEnhancement(tensors(g, system.basis, x, volume), parameters);
}

function gradient(sample: Sample, u: Matrix) {
  return matrix((i, j) =>
    u.reduce((x, p, k) => x + (p[i]! - u[0]![i]!) * sample.gradients[k]![j]!, 0)
  );
}
// With G the mode tensors and B the strain derivative, the local equation
// is H α = −∫ Gᵀ C E. The condensed tangent removes Dᵀ H⁻¹ D from the
// fixed-α tangent where D = ∫ Gᵀ C B. The geometric term uses total stress.
export function condenseEnhancement(
  system: HexaEnhancement,
  u?: Matrix,
  nonlinear = false,
  tangent = true
) {
  const rhs = modes.map(() => 0);
  const D = Array.from({ length: tangent ? 24 : 0 }, () => modes.map(() => 0));
  for (const { sample, weighted } of system.stations) {
    const du = u ? gradient(sample, u) : undefined;
    if (du) {
      const E = matrix(
        (i, j) =>
          0.5 *
          (du[i]![j]! +
            du[j]![i]! +
            (nonlinear ? du.reduce((v, row) => v + row[i]! * row[j]!, 0) : 0))
      );
      for (const [k, S] of weighted.entries()) rhs[k]! -= product(S, E);
    }
    if (!tangent) continue;
    for (const [k, S] of weighted.entries()) {
      // S contains the reference integration weight.
      const P = nonlinear && du ? matrix((i, j) => S[i]![j]! + dot(du[i]!, S[j]!)) : S;
      for (const [a, g] of sample.gradients.entries())
        for (const i of axes) D[3 * a + i]![k]! += dot(P[i]!, g);
    }
  }
  // Solve the nine local normal equations for the amplitudes and all
  // coupling columns together, using the scaled Cholesky factor.
  const { factor, d } = system;
  const right = rhs.map((value, i) => [value, ...D.map((row) => row[i]!)].map((x) => x / d[i]!));
  const x = choSolve({ c: factor, lower: true }, right);
  const column = (j: number) => x.map((row, i) => row[j]! / d[i]!);
  const parameters = column(0);
  const solved = D.map((_, j) => column(1 + j));
  return {
    parameters,
    station: (k: number) => combineEnhancement(system.stations[k]!.strain, parameters),
    correction: (i: number, j: number) => 0.5 * (dot(solved[i]!, D[j]!) + dot(solved[j]!, D[i]!)),
  };
}

// Raw Chrono 10 ChElementHexaANCF_3813 force diagnostic only. One term
// of the local normal-strain derivative reuses a single derivative of rr
// (the z component of the second corner) instead of the st shear derivative
// in each column. Its projection vanishes on rectangular reference cells.
// Keep the resulting non-equilibrated force out of all solvers.
export function addEASForceDefect(
  out: Float64Array,
  g: HexaGeometry,
  sample: Sample,
  dimensions: Vec,
  F: Matrix,
  piola: Matrix
) {
  const A = hexaJacobian(g, sample.coordinates).map((v, i) => scale(v, 2 / dimensions[i]!));
  const [r, s, t] = [A[0]!, A[1]!, A[2]!];
  const up = cross(r, s),
    normal = unit(up)!;
  const determinant = dot(up, t);
  const projection = (dot(cross(t, r), normal) * dot(up, normal)) / (determinant * determinant);
  // S_nn = nᵀ F⁻¹ P n, expressed in the local tangent frame.
  const cof = axes.map((i) => cross(F[(i + 1) % 3]!, F[(i + 2) % 3]!));
  const Snn =
    dot(
      piola.map((row) => dot(row, normal)),
      cof.map((row) => dot(row, normal))
    ) / dot(F[0]!, cof[0]!);
  const weight = projection * sample.volume * Snn;
  const constant = dot(F[2]!, r) * dot(sample.gradients[1]!, r);
  for (const [a, v] of sample.gradients.entries()) {
    const vs = dot(v, s),
      vt = dot(v, t);
    for (const i of axes)
      out[3 * a + i]! += weight * (constant - dot(F[i]!, s) * vt - dot(F[i]!, t) * vs);
  }
}
