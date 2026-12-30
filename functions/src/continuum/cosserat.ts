import {
  fiberLaw,
  fiberTrial,
  validateFiberHistory,
  type CosseratFiber,
  type CosseratFiberSection,
  type CosseratFiberLaw,
} from './cosserat-fiber';
import { matrixTrial, rigidityMatrix } from './cosserat-matrix';
import type { BeamSpline } from './spline-geometry';
import { readValue } from '../world/validate';
import { fields, scalar } from './common';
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

/** Material damping on strain and curvature rates in the section frame. */
export interface CosseratDamping {
  /** Objective rates by default. Use 'velocity-gradient' with the average
   * moment rule for Chrono 10 replay. This option can inject energy. */
  readonly rateRule?: 'objective' | 'velocity-gradient';
  /** Six nonnegative diagonal coefficients in N s and N m² s. */
  readonly linear?: readonly number[];
  /** Nonnegative multiple of the initial elastic section matrix, seconds. */
  readonly beta?: number;
}

/** Cosserat member, linear at one point unless a spline is requested. */
export interface CosseratBeam {
  /** Distributed material damping, independent of mass-proportional damping. */
  readonly damping?: CosseratDamping;
  /** Integrate axial and shear stresses over triangles in the local Y,Z plane.
   * Define yielding on fiber materials instead of on the six resultants. */
  readonly fiberSection?: CosseratFiberSection;
  /** Override all six elastic rigidities and their couplings in the local axes.
   * Supply shearRigidity on conventional diagonal sections. */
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

/** Signed and accumulated plastic history. Six generalized components
 * for a resultant law or one axial component per integration fiber. */
export interface CosseratHistory {
  readonly plasticStrain: readonly number[];
  readonly accumulated: readonly number[];
}

/** Section response. Energies and dissipation are per undeformed length. */
export interface CosseratResponse extends CosseratHistory {
  readonly strain: number[];
  readonly stress: number[];
  /** Six generalized elastic deformations, force-equivalent for fiber sections. */
  readonly elasticStrain: number[];
  /** Individual material responses in triangle then quadrature order. */
  readonly fibers?: CosseratFiber[];
  readonly increment: number[];
  /** Diagonal of the algorithmic stress derivative. */
  readonly tangent: number[];
  /** Full algorithmic derivative for a matrix-based section. */
  readonly tangentMatrix?: number[][];
  readonly elastic: number;
  /** Stored XY and XZ shear energy, including twist, for finite fibers. */
  readonly shearElastic?: number;
  readonly hardening: number;
  /** Irreversible energy increment relative to the supplied history. */
  readonly dissipated: number;
  /** Total irreversible energy over the loading history, including this trial. */
  readonly dissipation: number;
}

export interface CosseratLaw {
  damping?: { linear: number[]; beta: number; rateRule: NonNullable<CosseratDamping['rateRule']> };
  fiber?: CosseratFiberLaw;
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
    'fiberSection',
    'damping',
  ]);
  const { plasticity, momentRule = 'variational', historyRule = 'converged' } = input;
  let damping: CosseratLaw['damping'];
  if (input.damping !== undefined) {
    fields('Cosserat damping', input.damping, ['linear', 'beta', 'rateRule']);
    if (input.damping.linear === undefined && input.damping.beta === undefined)
      throw new RangeError('Expected linear or beta damping');
    const { linear = zeros(), beta = 0, rateRule = 'objective' } = input.damping;
    if (rateRule !== 'objective' && rateRule !== 'velocity-gradient')
      throw new RangeError('Expected objective or velocity-gradient damping rateRule');
    if (rateRule === 'velocity-gradient' && momentRule !== 'average')
      throw new RangeError('velocity-gradient damping requires the average moment rule');
    damping = {
      rateRule,
      linear: six('linear damping', linear, 'nonNegative'),
      beta: scalar('beta', beta, 'nonNegative'),
    };
  }
  const fiber = input.fiberSection === undefined ? undefined : fiberLaw(input.fiberSection, offset);
  if (
    fiber &&
    (input.rigidityMatrix !== undefined ||
      input.endRigidityMatrix !== undefined ||
      plasticity !== undefined)
  )
    throw new RangeError('A fiberSection has its own elasticity and yield laws');
  if (
    historyRule !== 'converged' &&
    (historyRule !== 'velocity-predictor' || (plasticity === undefined && !fiber?.yielding))
  )
    throw new RangeError('Invalid Cosserat historyRule or missing plasticity');
  if (momentRule !== 'variational' && momentRule !== 'average')
    throw new RangeError('Invalid Cosserat momentRule');
  const checkDamping = (C: number[]) => {
    if (damping && C.some((v, i) => !Number.isFinite(damping.linear[i]! + damping.beta * v)))
      throw new RangeError('Non-finite section damping');
  };
  if (fiber) checkDamping(fiber.rigidity.map((row, i) => row[i]!));
  if (fiber)
    return {
      ...(damping && { damping }),
      fiber,
      rigidityMatrix: fiber.rigidity,
      rigidity: fiber.rigidity.map((r, i) => r[i]!),
      momentRule,
      historyRule,
    };
  const C = input.rigidityMatrix === undefined ? undefined : rigidityMatrix(input.rigidityMatrix);
  const D =
    input.endRigidityMatrix === undefined ? undefined : rigidityMatrix(input.endRigidityMatrix);
  if (D && !C) throw new RangeError('endRigidityMatrix requires rigidityMatrix');
  const rigidity = C ? C.map((r, i) => r[i]!) : six('rigidity', rigidities, 'positive');
  checkDamping(rigidity);
  if (D) checkDamping(D.map((row, i) => row[i]!));
  const base = {
    rigidity,
    ...(damping && { damping }),
    ...(C && { rigidityMatrix: C }),
    ...(D && { endRigidityMatrix: D }),
  };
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

export function cosseratWidth(law: CosseratLaw) {
  return law.fiber?.yielding ? law.fiber.points.length : law.plasticity ? 6 : 0;
}

interface HistoryMember {
  readonly fpmPlastic?: { count: number };
  readonly cosserat?: CosseratLaw;
  readonly spline?: { stations: unknown[] };
}
export function validateCosseratHistory(
  history: Float64Array,
  elements?: readonly HistoryMember[]
) {
  if (!history.length) return;
  function check(j: number) {
    for (let k = 0; k < 6; k++) {
      const a = history[j + 6 + k]!,
        p = history[j + k]!;
      if (!Number.isFinite(a) || !Number.isFinite(p) || a < Math.abs(p))
        throw new RangeError(
          'Expected accumulated plastic strain at least as large as the signed magnitude'
        );
    }
  }
  if (!elements) {
    if (history.length % 12) throw new RangeError('Invalid Cosserat history size');
    for (let j = 0; j < history.length; j += 12) check(j);
    return;
  }
  let offset = 0;
  for (const e of elements) {
    if (e.fpmPlastic) {
      for (let i = 0; i < e.fpmPlastic.count; i++, offset += 12) check(offset);
      continue;
    }
    const law = e.cosserat;
    if (!law) continue;
    const width = cosseratWidth(law);
    if (!width) continue;
    for (let j = 0; j < (e.spline?.stations.length ?? 1); j++) {
      if (law.fiber) validateFiberHistory(law.fiber, history, offset);
      else check(offset);
      offset += 2 * width;
    }
  }
  if (offset !== history.length) throw new RangeError('Invalid beam material history size');
}

/** Constitutive trial without writing into the accepted state. */
export function cosseratTrial(
  law: CosseratLaw,
  strain: number[],
  history: Float64Array,
  station = 0,
  t = 0.5,
  reference?: number[]
): CosseratResponse {
  if (law.fiber) return fiberTrial(law.fiber, strain, history, station, reference);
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

export function independentLaw(rigidity: readonly number[] | CosseratMatrix, input: CosseratBeam) {
  return Array.isArray(rigidity?.[0])
    ? cosseratLaw(undefined, { ...input, rigidityMatrix: rigidity as CosseratMatrix }, 0)
    : cosseratLaw(rigidity as readonly number[], input, 0);
}

/** Update an independent section. Pass the previous response as history to continue a path. */
export function cosseratSectionResponse(
  rigidity: readonly number[] | CosseratMatrix,
  strain: readonly number[],
  plasticity?: CosseratPlasticity,
  previous?: CosseratHistory
): CosseratResponse {
  const input = plasticity === undefined ? {} : { plasticity };
  const law = independentLaw(rigidity, input);
  const history = new Float64Array(12);
  if (previous !== undefined) {
    if (!law.plasticity) throw new RangeError('A section history requires a plasticity law');
    history.set(six('plasticStrain', previous.plasticStrain, 'finite'));
    history.set(six('accumulated', previous.accumulated, 'nonNegative'), 6);
    validateCosseratHistory(history);
  }
  return cosseratTrial(law, six('strain', strain, 'finite'), history);
}
