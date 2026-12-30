// Two-node Timoshenko sections with a general elastic constitutive law.
// All matrices are given on the reference line in the member's local axes.
import { multiply, transpose } from '@danielsimonjr/mathts-functions';
import { principal, rigidityMatrix } from './cosserat-matrix';
import { readValue } from '../world/validate';
import type { CosseratPlasticity } from './cosserat';
import { fields, scalar } from './common';

type Matrix = readonly (readonly number[])[];

/** Fully populated matrix (FPM) section data at a beam endpoint. */
export interface FpmBeamSection {
  /** Symmetric positive definite 6x6, mapping axial strain, two engineering
   * shears, twist rate and Y,Z curvatures to N,Vy,Vz,T,My,Mz. */
  readonly rigidityMatrix: Matrix;
  /** Symmetric 6x6 line inertia in [v, omega] order. Includes first moments
   * and rotational inertia about the reference line, not the centroid. */
  readonly massMatrix: Matrix;
}

/** Two-node elastic beam with independent constitutive coupling at each end. */
export interface FpmBeamElement extends FpmBeamSection {
  readonly nodes: readonly number[];
  readonly up: readonly number[];
  /** Linearly interpolate matrix entries. Omitted matrices remain constant. */
  readonly endSection?: Partial<FpmBeamSection>;
  /** Use equilibrated force interpolation (default) or the locally frozen
   * cubic field and four-point integration of Chrono 10's tapered FPM beam. */
  readonly formulation?: 'equilibrated' | 'chrono-10';
}

/** Directional material damping in the local section axes. */
export interface FpmFrameElement extends FpmBeamElement {
  /** Six nonnegative factors in square-root seconds, in rigidity order.
   * The strain-rate law is diag(b) C diag(b). Defaults to zero. */
  readonly dampingFactors?: readonly number[];
  /** Factors at end B. Defaults to the end A factors. */
  readonly endDampingFactors?: readonly number[];
}

/** FPM beam with optional distributed mass in the rotating section frames. */
export interface FpmSpatialElement extends FpmFrameElement {
  /** Six independent yield limits on the coupled section resultants. */
  readonly plasticity?: CosseratPlasticity;
  /** Override limits and hardening at end B. Each entry varies linearly. */
  readonly endPlasticity?: Partial<CosseratPlasticity>;
  /** Optional free-velocity excursion before the converged endpoint update.
   * Has no effect on static loading. Requires plasticity. */
  readonly historyRule?: 'converged' | 'velocity-predictor';
  /** By default, lump by the selected massLumping rule. */
  readonly massRule?: 'lumped' | 'consistent';
  /** Objective station velocities by default. 'chrono-10' transports
   * reference operators with the chord and mean Y director. On a bent
   * member that convention can damp a rigid spin. */
  readonly velocityRule?: 'objective' | 'chrono-10';
}

export interface FpmDynamics {
  readonly consistent: boolean;
  readonly transported: boolean;
  readonly factors?: readonly [number[], number[]];
}

export function fpmMaterial(member: FpmFrameElement) {
  const { dampingFactors, endDampingFactors, ...beam } = member;
  if (dampingFactors === undefined && endDampingFactors === undefined) return { beam };
  const factors = (x: unknown) =>
    readValue('damping factors', x, { components: 6, rule: 'nonNegative' });
  const a = dampingFactors === undefined ? Array<number>(6).fill(0) : factors(dampingFactors);
  const b = endDampingFactors === undefined ? a : factors(endDampingFactors);
  return { beam, factors: [a, b] as const };
}

export function spatialMaterial(member: FpmSpatialElement) {
  const { massRule, velocityRule, plasticity, endPlasticity, historyRule, ...rest } = member;
  if (
    historyRule !== undefined &&
    (plasticity === undefined ||
      (historyRule !== 'converged' && historyRule !== 'velocity-predictor'))
  )
    throw new RangeError('Invalid FPM historyRule or missing plasticity');
  if (endPlasticity !== undefined && plasticity === undefined)
    throw new RangeError('endPlasticity requires FPM plasticity');
  if (massRule !== undefined && massRule !== 'lumped' && massRule !== 'consistent')
    throw new RangeError('Expected lumped or consistent FPM massRule');
  const { beam, factors } = fpmMaterial(rest);
  const consistent = massRule === 'consistent';
  if (velocityRule !== undefined && velocityRule !== 'objective' && velocityRule !== 'chrono-10')
    throw new RangeError('Expected objective or chrono-10 FPM velocityRule');
  if (velocityRule !== undefined && !consistent && !factors)
    throw new RangeError('FPM velocityRule requires consistent mass or directional damping');
  const dynamics: FpmDynamics | undefined =
    consistent || factors
      ? { consistent, transported: velocityRule === 'chrono-10', ...(factors && { factors }) }
      : undefined;
  return { beam, dynamics, plasticity, endPlasticity, historyRule };
}

const six = [0, 1, 2, 3, 4, 5];
const zeros = () => six.map(() => six.map(() => 0));

export function matrixEnd(beam: FpmBeamElement) {
  const keys = ['rigidityMatrix', 'massMatrix'];
  fields('FPM beam', beam, ['nodes', 'up', 'endSection', 'formulation', ...keys]);
  if (beam.endSection !== undefined) fields('FPM endSection', beam.endSection, keys);
  if (
    beam.formulation !== undefined &&
    beam.formulation !== 'equilibrated' &&
    beam.formulation !== 'chrono-10'
  )
    throw new RangeError('Unknown FPM beam formulation');
  return { ...beam, ...beam.endSection };
}

export function matrixStation(input: FpmBeamSection) {
  const C = rigidityMatrix(input.rigidityMatrix, 'beam rigidity matrix');
  const M = rigidityMatrix(input.massMatrix, 'beam mass matrix');
  // A thin cross section lies in YZ. This fixes the form of its inertia
  // and ensures row-sum translation has the correct angular momentum.
  const m = M[0]![0]!,
    y = -M[0]![5]!,
    z = M[0]![4]!;
  const yy = M[4]![4]!,
    zz = M[5]![5]!,
    yz = M[4]![5]!;
  const physical = [
    [m, 0, 0, 0, z, -y],
    [0, m, 0, -z, 0, 0],
    [0, 0, m, y, 0, 0],
    [0, -z, y, yy + zz, 0, 0],
    [z, 0, 0, 0, yy, yz],
    [-y, 0, 0, 0, yz, zz],
  ];
  for (const i of six)
    for (const j of six)
      if (
        !Number.isFinite(physical[i]![j]) ||
        Math.abs(M[i]![j]! - physical[i]![j]!) >
          128 * Number.EPSILON * Math.sqrt(M[i]![i]!) * Math.sqrt(M[j]![j]!)
      )
        throw new RangeError('Expected a physical YZ line inertia in the beam mass matrix');
  principal(physical, six, 'beam mass matrix');
  // Store reference, not centroidal, moments for linear interpolation.
  return {
    rigidityMatrix: C,
    massMatrix: physical,
    rigidity: C.map((r, i) => r[i]!),
    centers: [0, 0, 0, 0],
    elasticAngle: 0,
    coupling: [0, 0],
    massAngle: 0,
    inertia: [m, yy, zz],
    massProduct: -yz,
    massCenter: [scalar('center y', y / m, 'finite'), scalar('center z', z / m, 'finite')],
  };
}

export function matrixBlend(A: number[][], B: number[][], t: number) {
  return A.map((row, i) => row.map((v, j) => (1 - t) * v + t * B[i]![j]!));
}

export function matrixCompliance(C: number[][]) {
  const inverse = principal(C, six, 'beam rigidity matrix');
  return six.map((i) => inverse(six.map((j) => Number(i === j))));
}

// Checking 2A-B and 2B-A positive definite bounds the change in rigidity
// in every possible strain direction, including mixed force/moment modes.
export function matrixRefine(A: number[][], B: number[][]) {
  try {
    for (const t of [-1, 2]) principal(matrixBlend(A, B, t), six);
    return false;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return true;
  }
}

export const fpmRule = [
  [-0.8611363115940526, 0.34785484513745385],
  [-0.33998104358485626, 0.6521451548625461],
  [0.33998104358485626, 0.6521451548625461],
  [0.8611363115940526, 0.34785484513745385],
] as const;

// Reduced fields for a clamped A and arbitrary motion at B. For fixed
// local C, transverse displacements are cubic Hermite polynomials plus
// g times a constant shear. Constant axial strain and twist rate leave
// only two unknowns. Condense those by Vy+Mz'=0 and Vz-My'=0.
// Like the native FPM field, B holds C and the solved shears fixed when
// differentiating each local polynomial, even on a tapered member.
export function frozenFields(C: number[][], L: number, t: number) {
  const g = L * t * (1 - t) * (1 - 2 * t),
    dg = -6 * t * (1 - t); // g' - 1
  const ddg = (12 * t - 6) / L,
    dddg = 12 / (L * L);
  const a = C[1]![1]! + ddg * C[1]![5]! + dddg * C[5]![5]!;
  const b = C[1]![2]! - ddg * C[1]![4]! - dddg * C[4]![5]!;
  const c = C[2]![1]! + ddg * C[2]![5]! - dddg * C[4]![5]!;
  const d = C[2]![2]! - ddg * C[2]![4]! + dddg * C[4]![4]!;
  // Row scaling keeps sections spanning several stiffness scales usable.
  const det = 1 - (b / a) * (c / d);
  scalar('shear equilibrium determinant', det);
  const N = zeros(),
    B = zeros();
  for (const i of six) {
    const unit = (index: number) => Number(i === index);
    function bend(shift: number, slope: number) {
      return [
        t * t * ((3 - 2 * t) * shift + (t - 1) * L * slope),
        (6 * t * (1 - t) * shift) / L + t * (3 * t - 2) * slope,
        (((6 - 12 * t) * shift) / L + (6 * t - 2) * slope) / L,
        ((-12 * shift) / L + 6 * slope) / (L * L),
      ] as const;
    }
    const [v, dv, ddv, dddv] = bend(unit(1), unit(5));
    const [w, dw, ddw, dddw] = bend(unit(2), -unit(4));
    const shear = (k: number) =>
      (C[k]![0]! * unit(0)) / L + (C[k]![3]! * unit(3)) / L - C[k]![4]! * ddw + C[k]![5]! * ddv;
    const momentRate = (k: number) => -C[k]![4]! * dddw + C[k]![5]! * dddv;
    const ry = (-shear(1) - momentRate(5)) / a,
      rz = (-shear(2) + momentRate(4)) / d;
    const y = (ry - (b / a) * rz) / det,
      z = (rz - (c / d) * ry) / det;
    const q = [t * unit(0), v + g * y, w + g * z, t * unit(3), -dw - dg * z, dv + dg * y];
    const e = [unit(0) / L, y, z, unit(3) / L, -ddw - ddg * z, ddv + ddg * y];
    for (const k of six) {
      N[k]![i] = q[k]!;
      B[k]![i] = e[k]!;
    }
  }
  return { N, B };
}

export function frozenStiffness(A: number[][], B: number[][], L: number) {
  const S = zeros();
  for (const [x, w] of fpmRule) {
    const t = (1 + x) / 2,
      C = matrixBlend(A, B, t);
    const strain = frozenFields(C, L, t).B;
    const term = multiply(transpose(strain), multiply(C, strain)) as number[][];
    for (const i of six)
      for (let j = 0; j <= i; j++) S[j]![i] = S[i]![j]! += 0.5 * L * w * term[i]![j]!;
  }
  principal(S, six, 'FPM element stiffness');
  return S;
}
