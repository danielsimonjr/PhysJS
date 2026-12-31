/** Total Lagrangian solids with multiplicative, Hencky J2 or Drucker–Prager plasticity. */
import {
  type CsrMatrix,
  eigSym3,
  mat3Inverse,
  mat3MulVec,
  mat3Multiply,
  mat3Transpose,
} from '@danielsimonjr/mathts-functions';
import { fields, finite, scalar } from './common';
import { InvalidDeformation, solveNonlinear, solveSparseNonlinear } from './nonlinear';
import {
  createPlastic,
  createSparsePlastic,
  type Plastic,
  type PlasticMaterial,
  type ResolvedPlasticMaterial,
  type PlasticOptions,
  type SparsePlasticSolverOptions,
  type SparsePlasticSolveResult,
} from './plastic';
import type { SolidSolveResult, SolidSolverOptions } from './solid';
import { Triplets } from './sparse-solver';
import { solveSparseLU } from './sparse-lu';
import {
  hasNonsymmetricTangent,
  initialDruckerPragerHistory,
  plasticDilation,
  returnDruckerPrager,
  type DruckerPragerResponse,
} from './drucker-prager';
import { checkHexaTrial } from './hexahedron';
import type {
  StructuralElement,
  TetraElement,
  QuadraticTetraElement,
  HexaElement,
} from './structure';
import { checkQuadraticTrial } from './quadratic-tetra';
import { initializeSites, integratePlastic, type PlasticAssembly } from './plastic-quadrature';

/**
 * Weight P ∇N by reference volume (default) or current volume. The latter
 * reproduces Chrono's ANCF Hencky brick forces and is nonconservative.
 */
export type FinitePlasticForceVolume = 'reference' | 'current';

/** Sparse LU for non-associated flow or current-volume weighting. MINRES otherwise. */
export type SparseFinitePlasticSolverOptions = SparsePlasticSolverOptions;
export type SparseFinitePlasticSolveResult = SparsePlasticSolveResult;

/** Inputs for a solid model with finite plastic deformation. */
export interface FinitePlasticOptions extends Omit<PlasticOptions, 'elements'> {
  /** Selects the internal force integral only. Defaults to 'reference'. */
  readonly forceVolume?: FinitePlasticForceVolume;
  readonly elements: readonly ((TetraElement | QuadraticTetraElement | HexaElement) &
    PlasticMaterial)[];
}

/** Plastic metric and internal state retained between load steps. */
export interface FinitePlasticPointHistory {
  /** Symmetric inverse right plastic metric Fp^-1 Fp^-T in reference axes. */
  readonly inversePlasticMetric: readonly (readonly number[])[];
  readonly equivalentPlasticStrain: number;
  /** Non-associated flow stores the accumulated q Δλ per reference volume in Pa. */
  readonly deviatoricPlasticWork?: number;
  /** Accumulated compressive cap plastic volumetric compaction strain (>= 0). */
  readonly capPlasticStrain?: number;
  /** Accumulated elliptical cap plastic dissipation density in Pa. */
  readonly capPlasticWork?: number;
  /** Accumulated hydrostatic tension-cutoff plastic volumetric expansion strain (>= 0). */
  readonly tensionPlasticStrain?: number;
}

/** History at the center and, for bricks and ten-node cells, all quadrature points. */
export interface FinitePlasticHistory extends FinitePlasticPointHistory {
  readonly points?: readonly FinitePlasticPointHistory[];
}

type Cell = Extract<StructuralElement, { type: 'tetra' | 'hexa' }>;
/** Solid with finite plastic deformation and element history. */
export interface FinitePlastic extends Omit<Plastic, 'history' | 'type' | 'elements'> {
  readonly type: 'finite-plastic';
  /** The current-volume convention changes internal forces and their tangent only. */
  readonly forceVolume?: FinitePlasticForceVolume;
  readonly elements: readonly Cell[];
  history: readonly FinitePlasticHistory[];
}
/** Finite plasticity model with a sparse tangent matrix. */
export interface SparseFinitePlastic extends Omit<FinitePlastic, 'type'> {
  readonly type: 'sparse-finite-plastic';
}
/** Trial response and updated history of one material point. */
export interface FinitePlasticPointResponse extends FinitePlasticPointHistory {
  readonly type: 'tetra' | 'hexa';
  /** Current/reference volume and deformation gradient. */
  jacobian: number;
  deformation: number[][];
  /** Spatial elastic logarithmic strain. */
  elasticStrain: number[][];
  /** Kirchhoff, first Piola–Kirchhoff and Cauchy stress in Pa. */
  kirchhoff: number[][];
  piola: number[][];
  stress: number[][];
  /** Current calibrated yield stress and equivalent stress in Kirchhoff units. */
  yieldStress: number;
  vonMises: number;
  cauchyVonMises: number;
  /** Equivalent plastic strain added in this trial. */
  increment: number;
  druckerPrager?: DruckerPragerResponse;
}
/** Trial response at the center and all quadrature points of a brick or ten-node cell. */
export interface FinitePlasticElementResponse extends FinitePlasticPointResponse {
  readonly points?: readonly FinitePlasticPointResponse[];
}

/** Energy and assembled response of a finite plasticity model. */
export interface FinitePlasticResponse {
  /** Reference-volume energies in J. Their sum is an incremental potential
   * only for associated flow with reference-volume weighting. */
  elastic: number;
  hardening: number;
  dissipated: number;
  /** Nodal internal forces using the model's selected volume. */
  internal: Float64Array;
  /** Derivative of internal forces. Generally nonsymmetric under current-volume weighting or non-associated flow. */
  tangent: number[][];
  elements: FinitePlasticElementResponse[];
}
/** Assembled plastic response with a sparse tangent matrix. */
export interface SparseFinitePlasticResponse extends Omit<FinitePlasticResponse, 'tangent'> {
  tangent: CsrMatrix;
}

type Model = FinitePlastic | SparseFinitePlastic;
type Add = (i: number, j: number, value: number) => void;
type History = readonly FinitePlasticHistory[];
const axes = [0, 1, 2];

function initialize(
  options: FinitePlasticOptions,
  create: typeof createPlastic | typeof createSparsePlastic
) {
  fields('finite-plastic', options, [
    'nodes',
    'elements',
    'gravity',
    'damping',
    'massModel',
    'forceVolume',
  ]);
  const { forceVolume, ...mesh } = options;
  if (forceVolume !== undefined && forceVolume !== 'reference' && forceVolume !== 'current')
    throw new RangeError('Expected reference or current forceVolume');
  const { type: _, history: _small, elements, ...rest } = create(mesh);
  if (!elements.every((e): e is Cell => e.type !== 'truss'))
    throw new RangeError('Finite plasticity requires tetrahedra or hexahedra');
  const history = elements.map((e, i) =>
    initializeSites<FinitePlasticPointHistory>(e, () => ({
      ...initialDruckerPragerHistory(rest.materials[i]!),
      inversePlasticMetric: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      equivalentPlasticStrain: 0,
    }))
  );
  return { ...rest, elements, history, ...(forceVolume !== undefined && { forceVolume }) };
}
/** Initialize the solid and the plastic history of its elements. */
export function createFinitePlastic(options: FinitePlasticOptions): FinitePlastic {
  return { ...initialize(options, createPlastic), type: 'finite-plastic' };
}
/** Initialize a sparse model for finite plastic deformation. */
export function createSparseFinitePlastic(options: FinitePlasticOptions): SparseFinitePlastic {
  return { ...initialize(options, createSparsePlastic), type: 'sparse-finite-plastic' };
}

// MathTS mat3 kernels use column-major storage. Convert only for public tensors.
const matrix = () => new Float64Array(9);
const rows = (m: Float64Array) => axes.map((i) => axes.map((j) => m[i + 3 * j]!));
function product(a: Float64Array, b: Float64Array) {
  const out = matrix();
  mat3Multiply(out, a, b);
  return out;
}
function transpose(a: Float64Array) {
  const out = matrix();
  mat3Transpose(out, a);
  return out;
}
function apply(m: Float64Array, v: Float64Array | readonly number[]) {
  const out = new Float64Array(3);
  mat3MulVec(out, m, v);
  return out;
}
function determinant(m: Float64Array) {
  return (
    m[0]! * (m[4]! * m[8]! - m[5]! * m[7]!) -
    m[3]! * (m[1]! * m[8]! - m[2]! * m[7]!) +
    m[6]! * (m[1]! * m[5]! - m[2]! * m[4]!)
  );
}
function spectral(basis: Float64Array, values: ArrayLike<number>) {
  const out = matrix();
  for (const i of axes)
    for (let j = 0; j <= i; j++) {
      let v = 0;
      for (const k of axes) v += basis[i + 3 * k]! * values[k]! * basis[j + 3 * k]!;
      out[i + 3 * j] = out[j + 3 * i] = v;
    }
  return out;
}

// Sylvester's criterion and det(Cp^-1) = exp(-2 log Jp).
function admissible(c: Float64Array, target: number) {
  return c[0]! > 0 && c[0]! * c[4]! > c[1]! ** 2 && Math.abs(determinant(c) / target - 1) < 1e-7;
}

function metric(history: FinitePlasticPointHistory, dilation: number) {
  const m = history.inversePlasticMetric;
  if (
    !Array.isArray(m) ||
    m.length !== 3 ||
    !m.every((r) => Array.isArray(r) && r.length === 3 && r.every(Number.isFinite))
  )
    throw new RangeError('Invalid inverse plastic metric');
  const c = Float64Array.from(m.flat());
  if (c[1] !== c[3] || c[2] !== c[6] || c[5] !== c[7] || !admissible(c, Math.exp(-2 * dilation)))
    throw new RangeError(
      dilation
        ? 'Expected positive definite inverse plastic metric with consistent dilation'
        : 'Expected a positive definite isochoric inverse plastic metric'
    );
  return c;
}

// Divided differences of log, including its continuous repeated-root limit.
function logSlope(a: number, b: number) {
  const low = Math.min(a, b),
    gap = Math.abs(a - b);
  return gap === 0 ? 1 / low : Math.log1p(gap / low) / gap;
}

function response(
  e: Cell,
  material: ResolvedPlasticMaterial,
  prior: FinitePlasticPointHistory,
  u: Float64Array
) {
  const { mu, lambda, nodes, gradients } = e;
  const bulk = lambda + (2 * mu) / 3;
  const { yieldStress: initial, hardening: h } = material;
  const old = scalar('equivalentPlasticStrain', prior.equivalentPlasticStrain, 'nonNegative');
  const priorDilation = material.druckerPrager
    ? plasticDilation(
        material.druckerPrager,
        old,
        prior.capPlasticStrain,
        prior.tensionPlasticStrain
      )
    : 0;
  const previous = metric(prior, priorDilation);
  const f = matrix();
  for (const i of axes)
    for (const j of axes) {
      // Subtract a common translation before taking the material derivative.
      const origin = u[3 * nodes[0]! + i]!;
      f[i + 3 * j] = nodes.reduce(
        (sum, node, a) =>
          sum +
          (u[3 * node + i]! - (e.hexa?.dimensions && a >= 8 ? 0 : origin)) * gradients[a]![j]!,
        Number(i === j)
      );
    }
  const jacobian = determinant(f);
  if (!Number.isFinite(jacobian) || jacobian <= 1e-12)
    throw new InvalidDeformation(
      e.type === 'hexa' ? 'Collapsed or inverted hexahedron' : 'Collapsed or inverted tetrahedron'
    );
  const inverse = matrix();
  mat3Inverse(inverse, f);
  const b = product(product(f, previous), transpose(f));
  const beta = new Float64Array(3),
    q = matrix();
  // Match the plain matrix inputs used by the inertia and rolling solvers.
  // Mixed array representations can yield NaN eigenvalues on Bun 1.4.2.
  eigSym3(beta, q, [...b]);
  if (!beta.every((x) => Number.isFinite(x) && x > 0))
    throw new InvalidDeformation('Invalid elastic stretch');
  const trialVolume = Math.log(jacobian) - priorDilation;
  const logs = beta.map((x) => 0.5 * Math.log(x));
  const mean = (logs[0]! + logs[1]! + logs[2]!) / 3;
  const trial = logs.map((x) => 2 * mu * (x - mean));
  const equivalent = Math.sqrt(1.5) * Math.hypot(...trial);
  const radius = initial + h * old;
  // Ignore roundoff when re-evaluating an accepted point on the yield surface.
  const excess = equivalent - radius;
  const cone =
    material.druckerPrager &&
    returnDruckerPrager(
      material.druckerPrager,
      initial,
      h,
      old,
      mu,
      bulk,
      equivalent,
      bulk * trialVolume,
      prior.deviatoricPlasticWork,
      prior.capPlasticStrain,
      prior.tensionPlasticStrain,
      prior.capPlasticWork
    );
  const increment =
    cone?.increment ??
    (excess > 128 * Number.EPSILON * Math.max(mu, equivalent, radius) ? excess / (3 * mu + h) : 0);
  const equivalentPlasticStrain = old + increment;
  const yieldStress = initial + h * equivalentPlasticStrain;
  const factor = cone?.factor ?? (increment ? yieldStress / equivalent : 1);
  const meanStress = cone?.diagnostic.meanStress ?? bulk * trialVolume;
  const elasticVolume = cone ? meanStress / bulk : trialVolume;
  const tau = trial.map((s) => meanStress + factor * s);
  const elastic = trial.map((s) => elasticVolume / 3 + (factor * s) / (2 * mu));
  const kirchhoff = spectral(q, tau);
  const piola = product(kirchhoff, transpose(inverse));
  // An elastic step retains the exact old metric. For plastic loading the
  // exponential update is coaxial with the trial elastic left stretch.
  const inverseAxes = product(inverse, q);
  let next = previous;
  const plasticActive =
    increment > 0 || (cone !== undefined && cone.diagnostic.branch !== 'elastic');
  if (plasticActive) {
    next = spectral(
      inverseAxes,
      elastic.map((x) => Math.exp(2 * x))
    );
    // Roundoff correction retains the volume change of the plastic flow rule.
    const target = cone ? Math.exp(-2 * cone.diagnostic.plasticVolumetricStrain) : 1;
    const scale = Math.cbrt(determinant(next) / target);
    if (!(Number.isFinite(scale) && scale > 0))
      throw new InvalidDeformation('Invalid plastic stretch');
    for (let i = 0; i < 9; i++) next[i]! /= scale;
    if (!admissible(next, target)) throw new InvalidDeformation('Ill-conditioned plastic metric');
  }
  const result: FinitePlasticPointResponse = {
    type: e.type,
    jacobian,
    deformation: rows(f),
    elasticStrain: rows(spectral(q, elastic)),
    kirchhoff: rows(kirchhoff),
    piola: rows(piola),
    stress: rows(kirchhoff.map((t) => t / jacobian)),
    yieldStress,
    vonMises: factor * equivalent,
    cauchyVonMises: (factor * equivalent) / jacobian,
    increment,
    equivalentPlasticStrain,
    inversePlasticMetric: rows(next),
    ...(cone && { druckerPrager: cone.diagnostic }),
    ...(cone?.work !== undefined && { deviatoricPlasticWork: cone.work }),
    ...(cone?.capPlasticStrain !== undefined && { capPlasticStrain: cone.capPlasticStrain }),
    ...(cone?.capPlasticWork !== undefined && { capPlasticWork: cone.capPlasticWork }),
    ...(cone?.tensionPlasticStrain !== undefined && {
      tensionPlasticStrain: cone.tensionPlasticStrain,
    }),
  };
  const energy = 0.5 * e.volume * tau.reduce((sum, t, i) => sum + t * elastic[i]!, 0);
  return {
    result,
    energy,
    piola,
    q,
    inverseAxes,
    tau,
    trial,
    beta,
    bulk: cone?.tangentBulk ?? bulk,
    cone,
    mu,
    factor,
    equivalent,
    increment,
    h,
  };
}

function assembleElement(
  e: Cell,
  state: ReturnType<typeof response>,
  internal: Float64Array,
  add: Add,
  current: boolean
) {
  const { q, piola, tau, beta, bulk, mu, trial, factor, equivalent, increment, h, inverseAxes } =
    state;
  const { nodes, gradients } = e;
  const volume = current ? e.volume * state.result.jacobian : e.volume;
  const qt = transpose(q),
    pullback = transpose(inverseAxes);
  const gradientsLocal = gradients.map((g) => apply(pullback, g));
  const correction =
    state.cone?.projection ?? (increment ? 3 * mu * (h / (3 * mu + h) - factor) : 0);
  const meanFromShear = state.cone?.meanFromShear ?? 0;
  const shearFromVolume = state.cone?.shearFromVolume ?? 0;
  const activeShear = state.cone
    ? state.cone.diagnostic.branch !== 'elastic' && factor > 0
    : increment > 0;
  const normal = trial.map((x) => (activeShear && equivalent > 0 ? x / equivalent : 0));
  const shear = matrix();
  for (const i of axes)
    for (const j of axes)
      if (i !== j) shear[i + 3 * j] = mu * factor * logSlope(beta[i]!, beta[j]!);
  for (const [a, node] of nodes.entries()) {
    const f = apply(piola, gradients[a]!);
    for (const k of axes) internal[3 * node + k]! += volume * f[k]!;
  }
  // Work in trial principal axes. A unit perturbation of node b along
  // axis j gives L = delta F F^-1 = e_j (gradient_b)^T. The derivative of
  // log(b_e)/2 acts on L b_e + b_e L^T by the log divided differences.
  for (const [b, nodeB] of nodes.entries()) {
    const y = gradientsLocal[b]!;
    const columns = axes.map((j) => {
      const dt = matrix();
      for (const i of axes) {
        dt[4 * i] =
          (bulk +
            2 * mu * factor * (Number(i === j) - 1 / 3) +
            correction * normal[i]! * normal[j]! +
            meanFromShear * normal[j]! +
            shearFromVolume * normal[i]!) *
          y[j]!;
        if (i !== j) dt[i + 3 * j] = dt[j + 3 * i] = shear[i + 3 * j]! * beta[i]! * y[i]!;
      }
      return dt;
    });
    for (const [a, nodeA] of nodes.entries()) {
      const x = gradientsLocal[a]!,
        block = matrix();
      for (const j of axes) {
        const change = apply(columns[j]!, x);
        // delta P = (delta tau - tau L^T) F^-T includes geometric stiffness.
        // For J P, add J tr(L) P. In these axes tr(L) = y[j].
        // This term is generally nonsymmetric even for J = 1.
        for (const i of axes) {
          const dp = change[i]! - tau[i]! * y[i]! * x[j]!;
          block[i + 3 * j] = current ? dp + tau[i]! * x[i]! * y[j]! : dp;
        }
      }
      const world = product(product(q, block), qt);
      for (const i of axes)
        for (const j of axes) add(3 * nodeA + i, 3 * nodeB + j, volume * world[i + 3 * j]!);
    }
  }
}

function assemble(s: Model, u: Float64Array, history: History, add: Add) {
  if (u.length !== s.rest.length || history.length !== s.elements.length)
    throw new RangeError('Mismatched finite plastic state');
  finite(u);
  const out: PlasticAssembly = {
    internal: new Float64Array(u.length),
    add,
    elastic: 0,
    hardening: 0,
    dissipated: 0,
  };
  const elements = s.elements.map((e, k) => {
    const material = s.materials[k]!;
    let displacement = u;
    if (e.quadratic || e.hexa) {
      const local = e.nodes.map((n) => Array.from(u.subarray(3 * n, 3 * n + 3)));
      if (e.hexa) checkHexaTrial(e.hexa, local);
      else checkQuadraticTrial(e.quadratic!, local);
      displacement = Float64Array.from(local.flat());
    }
    return integratePlastic<FinitePlasticPointHistory, FinitePlasticPointResponse>(
      e,
      material,
      history[k]!,
      out,
      (cell, old, target) => {
        const state = response(cell, material, old, displacement);
        if (target) {
          assembleElement(cell, state, target.internal, target.add, s.forceVolume === 'current');
          target.elastic += state.energy;
        }
        return state.result;
      }
    );
  });
  const { internal, elastic, hardening, dissipated } = out;
  finite(internal);
  if (![elastic, hardening, dissipated].every(Number.isFinite))
    throw new InvalidDeformation('Non-finite finite-plastic response');
  return { internal, elements, elastic, hardening, dissipated };
}

function dense(s: FinitePlastic, u: Float64Array, history: History): FinitePlasticResponse {
  const n = s.rest.length;
  const tangent = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const state = assemble(s, u, history, (i, j, x) => {
    tangent[i]![j]! += x;
  });
  if (!tangent.every((row) => row.every(Number.isFinite)))
    throw new InvalidDeformation('Non-finite finite-plastic tangent');
  return { ...state, tangent };
}

/** Trial response from the last accepted state. This call never commits history. */
export function finitePlasticResponse(
  s: FinitePlastic,
  displacement: Float64Array = s.displacement
) {
  return dense(s, displacement, s.history);
}
/** Assemble the element response and sparse tangent matrix. */
export function sparseFinitePlasticResponse(
  s: SparseFinitePlastic,
  displacement: Float64Array = s.displacement
): SparseFinitePlasticResponse {
  const entries = new Triplets(s.rest.length);
  const state = assemble(s, displacement, s.history, (i, j, v) => entries.add(i, j, v));
  return { ...state, tangent: entries.finish() };
}

function pointHistory({
  inversePlasticMetric,
  equivalentPlasticStrain,
  deviatoricPlasticWork,
  capPlasticStrain,
  capPlasticWork,
  tensionPlasticStrain,
}: FinitePlasticPointHistory) {
  return {
    inversePlasticMetric,
    equivalentPlasticStrain,
    ...(deviatoricPlasticWork !== undefined && { deviatoricPlasticWork }),
    ...(capPlasticStrain !== undefined && { capPlasticStrain }),
    ...(capPlasticWork !== undefined && { capPlasticWork }),
    ...(tensionPlasticStrain !== undefined && { tensionPlasticStrain }),
  };
}
function commit(s: Model, history: History) {
  s.history = history.map((e) => ({
    ...pointHistory(e),
    ...(e.points && { points: e.points.map(pointHistory) }),
  }));
  s.previousLoad.set(s.load);
}
function law(s: Model) {
  return { initial: s.history, previousLoad: s.previousLoad, prescribed: s.prescribed };
}
function nonsymmetric(s: Model) {
  return s.forceVolume === 'current' || s.materials.some(hasNonsymmetricTangent);
}
// Neither current-volume weighting nor non-associated flow admit a scalar incremental potential.
// Omit the energy criterion so Newton must reduce the equilibrium residual.
function evaluation(energySearch: boolean, r: Omit<FinitePlasticResponse, 'tangent'>) {
  return {
    internal: r.internal,
    history: r.elements,
    ...(energySearch && { strainEnergy: r.elastic + r.hardening + r.dissipated }),
  };
}
function solve(s: FinitePlastic, options: SolidSolverOptions, dt?: number): SolidSolveResult {
  const energySearch = !nonsymmetric(s);
  const { report, history } = solveNonlinear<History>(
    s,
    {
      ...law(s),
      evaluate(u, prior) {
        const r = dense(s, u, prior);
        return { ...evaluation(energySearch, r), tangent: r.tangent };
      },
    },
    options,
    dt
  );
  commit(s, history);
  return report;
}
function solveSparse(
  s: SparseFinitePlastic,
  options: SparseFinitePlasticSolverOptions,
  dt?: number
): SparseFinitePlasticSolveResult {
  if (nonsymmetric(s)) {
    const { report, history } = solveSparseLU(
      s,
      s.history,
      (u, prior, add) => assemble(s, u, prior, add),
      options,
      dt
    );
    commit(s, history);
    return report;
  }
  const { report, history } = solveSparseNonlinear<History>(
    s,
    {
      ...law(s),
      evaluate(u, prior, add) {
        return evaluation(true, assemble(s, u, prior, add));
      },
    },
    options,
    dt
  );
  commit(s, history);
  return report;
}

/** Solve for equilibrium with finite plastic deformation. */
export function solveFinitePlastic(s: FinitePlastic, options: SolidSolverOptions = {}) {
  return solve(s, options);
}
/** Solve for equilibrium with a sparse plastic tangent matrix. */
export function solveSparseFinitePlastic(
  s: SparseFinitePlastic,
  options: SparseFinitePlasticSolverOptions = {}
) {
  return solveSparse(s, options);
}
/** Advance a finite plasticity model by one time step. */
export function stepFinitePlastic(s: FinitePlastic, dt: number, options: SolidSolverOptions = {}) {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solve(s, options, dt);
}
/** Advance a sparse finite plasticity model by one time step. */
export function stepSparseFinitePlastic(
  s: SparseFinitePlastic,
  dt: number,
  options: SparseFinitePlasticSolverOptions = {}
) {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSparse(s, options, dt);
}
