import { matrixTrial, rigidityMatrix } from './cosserat-matrix';
import type { BeamSpline } from './spline-geometry';
import { readValue } from '../world/validate';
import { fields } from './common';
import { InvalidDeformation } from './nonlinear';

/** Independent resultant yields, ordered N, Vy, Vz, T, My, Mz. */
export interface CosseratPlasticity {
  /** Initial symmetric thresholds in N and N m. */
  readonly yield: readonly number[];
  /** Slope of threshold versus accumulated plastic strain or curvature. */
  readonly hardening?: readonly number[];
  /** Slope of backstress versus signed plastic strain or curvature. */
  readonly kinematicHardening?: readonly number[];
}

/** Symmetric positive definite 6 by 6 section rigidity, in the order
 * axial, shear Y, shear Z, twist, bending Y and bending Z. */
export type CosseratMatrix = readonly (readonly number[])[];

/** Cosserat member, linear at one point unless a spline is requested. */
export interface CosseratBeam {
  /** Override all six elastic rigidities and their couplings in the local axes.
   * Without a matrix, supply the two shearRigidity values on the member. */
  readonly rigidityMatrix?: CosseratMatrix;
  /** Optional second matrix, linearly interpolated in the original normalized
   * knot coordinate. A two-node member uses its midpoint value. */
  readonly endRigidityMatrix?: CosseratMatrix;
  /** Use a clamped higher-order control net instead of two endpoints. */
  readonly spline?: BeamSpline;
  readonly plasticity?: CosseratPlasticity;
  /** Exact derivatives of section strain energy by default. 'average'
   * distributes the force couple by basis value as in Chrono 10. */
  readonly momentRule?: 'variational' | 'average';
  /** By default only converged states advance the material. Select 'velocity-predictor'
   * to include a free-flight excursion before each converged dynamic substep. */
  readonly historyRule?: 'converged' | 'velocity-predictor';
}

/** State at one material point in axial, Y shear, Z shear, twist, Y and Z bending order. */
export interface CosseratHistory {
  readonly plasticStrain: readonly number[];
  readonly accumulated: readonly number[];
}

/** Section response. Energies and dissipation are per undeformed length. */
export interface CosseratResponse extends CosseratHistory {
  readonly strain: number[];
  readonly stress: number[];
  readonly elasticStrain: number[];
  readonly increment: number[];
  /** Diagonal of the algorithmic stress derivative. */
  readonly tangent: number[];
  /** Full algorithmic derivative for a matrix-based section. */
  readonly tangentMatrix?: number[][];
  readonly elastic: number;
  readonly hardening: number;
  /** Irreversible energy increment relative to the supplied history. */
  readonly dissipated: number;
  /** Total irreversible energy over the loading history, including this trial. */
  readonly dissipation: number;
}

export interface CosseratLaw {
  rigidity: number[];
  rigidityMatrix?: number[][];
  endRigidityMatrix?: number[][];
  momentRule: 'variational' | 'average';
  historyRule: 'converged' | 'velocity-predictor';
  plasticity?: {
    yield: number[];
    hardening: number[];
    kinematicHardening: number[];
    offset: number;
  };
}

const zeros = () => new Array<number>(6).fill(0);
const six = (name: string, v: unknown, rule: 'positive' | 'nonNegative' | 'finite') =>
  readValue(name, v, { components: 6, rule });

export function cosseratLaw(
  rigidities: readonly number[] | undefined,
  input: CosseratBeam,
  offset: number
): CosseratLaw {
  fields('cosserat', input, [
    'plasticity',
    'momentRule',
    'historyRule',
    'spline',
    'rigidityMatrix',
    'endRigidityMatrix',
  ]);
  const { plasticity, momentRule = 'variational', historyRule = 'converged' } = input;
  if (
    historyRule !== 'converged' &&
    (historyRule !== 'velocity-predictor' || plasticity === undefined)
  )
    throw new RangeError('Invalid Cosserat historyRule or missing plasticity');
  if (momentRule !== 'variational' && momentRule !== 'average')
    throw new RangeError('Invalid Cosserat momentRule');
  const C = input.rigidityMatrix === undefined ? undefined : rigidityMatrix(input.rigidityMatrix);
  const D =
    input.endRigidityMatrix === undefined ? undefined : rigidityMatrix(input.endRigidityMatrix);
  if (D && !C) throw new RangeError('endRigidityMatrix requires rigidityMatrix');
  const rigidity = C ? C.map((r, i) => r[i]!) : six('rigidity', rigidities, 'positive');
  const base = { rigidity, ...(C && { rigidityMatrix: C }), ...(D && { endRigidityMatrix: D }) };
  // Keep the original field order for existing checkpoint references.
  if (plasticity === undefined) return { ...base, momentRule, historyRule };
  fields('cosserat plasticity', plasticity, ['yield', 'hardening', 'kinematicHardening']);
  const { hardening = zeros(), kinematicHardening = zeros() } = plasticity;
  const law = {
    yield: six('yield', plasticity.yield, 'positive'),
    hardening: six('hardening', hardening, 'nonNegative'),
    kinematicHardening: six('kinematicHardening', kinematicHardening, 'nonNegative'),
    offset,
  };
  for (const [i, K] of rigidity.entries())
    if (
      !Number.isFinite(
        Math.max(K, D?.[i]?.[i] ?? 0) + law.hardening[i]! + law.kinematicHardening[i]!
      )
    )
      throw new RangeError('Non-finite Cosserat return modulus');
  return { ...base, plasticity: law, momentRule, historyRule };
}

export function validateCosseratHistory(history: Float64Array) {
  if (history.length % 12) throw new RangeError('Invalid Cosserat history size');
  for (let j = 0; j < history.length; j += 12)
    for (let k = 0; k < 6; k++) {
      const a = history[j + 6 + k]!,
        p = history[j + k]!;
      if (!Number.isFinite(a) || !Number.isFinite(p) || a < Math.abs(p))
        throw new RangeError(
          'Expected accumulated plastic strain at least as large as the signed magnitude'
        );
    }
}

/** Constitutive trial without writing into the accepted state. */
export function cosseratTrial(
  law: CosseratLaw,
  strain: number[],
  history: Float64Array,
  station = 0,
  t = 0.5
): CosseratResponse {
  if (law.rigidityMatrix) return matrixTrial(law, strain, history, station, t);
  const { rigidity, plasticity: m } = law;
  const stress = zeros(),
    elasticStrain = zeros(),
    plasticStrain = zeros(),
    accumulated = zeros(),
    increment = zeros(),
    tangent = zeros();
  let elastic = 0,
    hardening = 0,
    dissipated = 0,
    dissipation = 0;
  for (const [i, K] of rigidity.entries()) {
    const v = strain[i]!;
    let p = 0,
      a = 0,
      D = K;
    if (m) {
      const offset = m.offset + 12 * station;
      p = history[offset + i]!;
      a = history[offset + 6 + i]!;
      const Y = m.yield[i]!,
        H = m.hardening[i]!,
        B = m.kinematicHardening[i]!;
      const shifted = K * (v - p) - B * p;
      const excess = Math.abs(shifted) - (Y + H * a);
      // Use the elastic derivative at a reversal or on the surface.
      if (
        excess >
        32 * Number.EPSILON * Math.max(Y, Math.abs(shifted), Math.abs(v) * K, Math.abs(p) * K)
      ) {
        const dg = excess / (K + H + B);
        a += dg;
        p += Math.sign(shifted) * dg;
        increment[i] = dg;
        D = K * ((H + B) / (K + H + B));
        dissipated += Y * dg;
      }
      hardening += 0.5 * (H * a * a + B * p * p);
      dissipation += Y * a;
    }
    const e = v - p;
    stress[i] = K * e;
    elastic += 0.5 * stress[i]! * e;
    tangent[i] = D;
    elasticStrain[i] = e;
    plasticStrain[i] = p;
    accumulated[i] = a;
  }
  if (
    ![
      elastic,
      hardening,
      dissipated,
      dissipation,
      ...tangent,
      ...stress,
      ...plasticStrain,
      ...accumulated,
    ].every(Number.isFinite)
  )
    throw new InvalidDeformation('Non-finite Cosserat constitutive response');
  return {
    strain,
    stress,
    tangent,
    elasticStrain,
    plasticStrain,
    accumulated,
    increment,
    elastic,
    hardening,
    dissipated,
    dissipation,
  };
}

/** Update an independent section. Pass the previous response as history to continue a path. */
export function cosseratSectionResponse(
  rigidity: readonly number[] | CosseratMatrix,
  strain: readonly number[],
  plasticity?: CosseratPlasticity,
  previous?: CosseratHistory
): CosseratResponse {
  const input = plasticity === undefined ? {} : { plasticity };
  const law = Array.isArray(rigidity?.[0])
    ? cosseratLaw(undefined, { ...input, rigidityMatrix: rigidity as CosseratMatrix }, 0)
    : cosseratLaw(rigidity as readonly number[], input, 0);
  const history = new Float64Array(12);
  if (previous !== undefined) {
    if (!law.plasticity) throw new RangeError('A section history requires a plasticity law');
    history.set(six('plasticStrain', previous.plasticStrain, 'finite'));
    history.set(six('accumulated', previous.accumulated, 'nonNegative'), 6);
    validateCosseratHistory(history);
  }
  return cosseratTrial(law, six('strain', strain, 'finite'), history);
}
