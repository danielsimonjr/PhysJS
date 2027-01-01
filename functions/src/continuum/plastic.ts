import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { dot, sub } from '../collision/vector';
import { fields, finite, scalar, vector } from './common';
import { solveNonlinear, solveSparseNonlinear } from './nonlinear';
import { Triplets } from './sparse-solver';
import { initializeSites, integratePlastic, type PlasticAssembly } from './plastic-quadrature';
import { solveSparseLU } from './sparse-lu';
import {
  hasNonsymmetricTangent,
  initialDruckerPragerHistory,
  plasticDilation,
  plasticEnergy,
  readDruckerPrager,
  returnDruckerPrager,
  type DruckerPragerOptions,
  type DruckerPragerResponse,
} from './drucker-prager';
export type { DruckerPragerOptions, DruckerPragerResponse } from './drucker-prager';
import type {
  SolidSolveResult,
  SolidSolverOptions,
  SparseSolidSolverOptions,
  SparseSolidSolveResult,
} from './solid';
import {
  createStructure,
  createSparseStructure,
  type StructuralElement,
  type Structure,
  type StructureNode,
  type StructureOptions,
  type TetraElement,
  type HexaElement,
  type QuadraticTetraElement,
  type TrussElement,
} from './structure';

/** Associated reference-volume flow uses MINRES. Non-associated flow and
 * current-volume forces use sparse LU ordering and refinement controls. */
export type SparsePlasticSolverOptions = SparseSolidSolverOptions;
export type SparsePlasticSolveResult = SparseSolidSolveResult;

/** Constitutive parameters for plastic deformation. */
export interface PlasticMaterial {
  /** Initial yield stress in Pa, uniaxial for J2 or calibrated for Drucker–Prager. */
  readonly yieldStress: number;
  /** Increase of yield stress per unit equivalent plastic strain in Pa. Default zero. */
  readonly hardening?: number;
  /** Pressure-dependent yield for tetrahedra or bricks. Omit for J2. */
  readonly druckerPrager?: DruckerPragerOptions;
}

export type ResolvedPlasticMaterial = PlasticMaterial & { readonly hardening: number };

/** Mesh node for a plasticity model. */
export interface PlasticNode extends StructureNode {
  /** Initial target displacements in metres. Nonzero entries require a fixed axis. */
  readonly prescribed?: readonly number[];
}

/** Material and mesh inputs for a plasticity calculation. */
export interface PlasticOptions extends Omit<
  StructureOptions,
  'nodes' | 'elements' | 'quadraticConvention'
> {
  readonly nodes: readonly PlasticNode[];
  readonly elements: readonly ((TetraElement | QuadraticTetraElement | HexaElement | TrussElement) &
    PlasticMaterial)[];
}

/** Plastic strain and hardening at one tetrahedral material point. */
export interface TetraPlasticHistory {
  type: 'tetra';
  plasticStrain: number[][];
  equivalentPlasticStrain: number;
  /** Non-associated flow stores the accumulated q Δλ per reference volume in Pa. */
  readonly deviatoricPlasticWork?: number;
  /** Accumulated compressive cap plastic volumetric compaction strain (>= 0). */
  readonly capPlasticStrain?: number;
  /** Accumulated elliptical cap plastic dissipation density in Pa. */
  readonly capPlasticWork?: number;
  /** Accumulated hydrostatic tension-cutoff plastic volumetric expansion strain (>= 0). */
  readonly tensionPlasticStrain?: number;
}

export interface HexaPlasticHistory extends Omit<TetraPlasticHistory, 'type'> {
  type: 'hexa';
}
type PointHistory = TetraPlasticHistory | HexaPlasticHistory;

/** Internal variables retained between plastic load steps. */
export type PlasticHistory =
  | { type: 'truss'; plasticStrain: number; equivalentPlasticStrain: number }
  | (PointHistory & {
      /** Bricks and ten-node cells retain all integration sites in addition to the center diagnostic. */
      readonly points?: readonly PointHistory[];
    });

/** Dense structural model with plastic history. */
export interface Plastic extends Omit<Structure, 'type' | 'stiffness'> {
  readonly type: 'plastic';
  readonly materials: readonly ResolvedPlasticMaterial[];
  /** Target displacements at fixed coordinates for the next solve. */
  readonly prescribed: Float64Array;
  /** Last accepted loads, used as the start of the next static ramp. */
  readonly previousLoad: Float64Array;
  /** Last converged internal variables, one entry per element. */
  history: readonly PlasticHistory[];
}

/** Sparse structural model with plastic history. */
export interface SparsePlastic extends Omit<Plastic, 'type'> {
  readonly type: 'sparse-plastic';
}

interface PlasticStress {
  /** Updated yield stress and equivalent stress in Pa. */
  yieldStress: number;
  vonMises: number;
  /** Increase of equivalent plastic strain during this trial. */
  increment: number;
  druckerPrager?: DruckerPragerResponse;
}

/** Trial stress and history at one tetrahedral material point. */
export interface TetraPlasticResponse extends TetraPlasticHistory, PlasticStress {
  strain: number[][];
  elasticStrain: number[][];
  stress: number[][];
}

export interface HexaPlasticResponse extends Omit<TetraPlasticResponse, 'type'> {
  type: 'hexa';
}
type PointResponse = TetraPlasticResponse | HexaPlasticResponse;

/** Plastic response of one element. Bricks and quadratic tetrahedra also report each integration point. */
export type PlasticElementResponse =
  | (Extract<PlasticHistory, { type: 'truss' }> &
      PlasticStress & {
        strain: number;
        elasticStrain: number;
        stress: number;
        force: number;
      })
  | (PointResponse & { readonly points?: readonly PointResponse[] });

/** Assembled response of the dense plasticity model. */
export interface PlasticResponse {
  /** Recoverable elastic energy, stored hardening energy and accumulated dissipation in J. */
  elastic: number;
  hardening: number;
  dissipated: number;
  internal: Float64Array;
  /** Consistent tangent at the trial displacement for the committed history. */
  tangent: number[][];
  elements: PlasticElementResponse[];
}

/** Assembled response of the sparse plasticity model. */
export interface SparsePlasticResponse extends Omit<PlasticResponse, 'tangent'> {
  /** Consistent full tangent at the trial state, including supported axes. */
  tangent: CsrMatrix;
}

interface Assembly extends PlasticAssembly {
  elements: PlasticElementResponse[];
}

const axes = [0, 1, 2];
const tensor = (entry: (i: number, j: number) => number): number[][] =>
  axes.map((i) => axes.map((j) => entry(i, j)));

function initialize(
  options: PlasticOptions,
  create: typeof createStructure | typeof createSparseStructure
): Omit<Plastic, 'type'> {
  fields('plastic', options, ['nodes', 'elements', 'gravity', 'damping', 'massModel']);
  if (!Array.isArray(options.elements)) throw new TypeError('Expected plastic elements');
  const materials: ResolvedPlasticMaterial[] = [];
  const elements = options.elements.map(
    ({ yieldStress, hardening = 0, druckerPrager, ...element }) => {
      if (element.type === 'hexa' && element.enhancedStrain !== undefined)
        throw new RangeError('enhancedStrain requires linear elasticity or stvk');
      if (druckerPrager !== undefined && element.type !== 'tetra' && element.type !== 'hexa')
        throw new RangeError('Drucker-Prager requires tetrahedra or hexahedra');
      materials.push({
        yieldStress: scalar('yieldStress', yieldStress),
        hardening: scalar('hardening', hardening, 'nonNegative'),
        ...(druckerPrager !== undefined && { druckerPrager: readDruckerPrager(druckerPrager) }),
      });
      return element;
    }
  );
  if (!Array.isArray(options.nodes)) throw new TypeError('Expected plastic nodes');
  const nodes = options.nodes.map(({ prescribed: _target, ...node }) => node);
  const { stiffness: _elastic, type: _type, ...state } = create({ ...options, nodes, elements });
  const prescribed = new Float64Array(state.rest.length);
  for (const [a, node] of options.nodes.entries())
    if (node.prescribed !== undefined) prescribed.set(vector('prescribed', node.prescribed), 3 * a);
  if (state.free.some((i) => prescribed[i] !== 0))
    throw new RangeError('Prescribed displacement requires a fixed axis');
  const history: PlasticHistory[] = state.elements.map((e, i) =>
    e.type === 'truss'
      ? { type: 'truss', plasticStrain: 0, equivalentPlasticStrain: 0 }
      : initializeSites<PointHistory>(e, () => ({
          type: e.type,
          plasticStrain: tensor(() => 0),
          equivalentPlasticStrain: 0,
          ...initialDruckerPragerHistory(materials[i]!),
        }))
  );
  return {
    ...state,
    materials,
    history,
    prescribed,
    previousLoad: new Float64Array(state.rest.length),
  };
}

/** Initialize the dense model and its constitutive history. */
export function createPlastic(options: PlasticOptions): Plastic {
  return { ...initialize(options, createStructure), type: 'plastic' };
}

/** Initialize the sparse model and its constitutive history. */
export function createSparsePlastic(options: PlasticOptions): SparsePlastic {
  return { ...initialize(options, createSparseStructure), type: 'sparse-plastic' };
}

// A trial exactly on the current yield surface uses the elastic unloading branch.
function plasticIncrement(trial: number, radius: number, denominator: number): number {
  const excess = trial - radius;
  return excess > 32 * Number.EPSILON * Math.max(trial, radius) ? excess / denominator : 0;
}

function trussResponse(
  e: Extract<StructuralElement, { type: 'truss' }>,
  old: Extract<PlasticHistory, { type: 'truss' }>,
  material: ResolvedPlasticMaterial,
  u: number[][],
  out: Assembly
): void {
  const { young, area, axis, length, nodes } = e;
  const { yieldStress: initial, hardening: h } = material;
  const strain = dot(sub(u[1]!, u[0]!), axis) / length;
  const trial = young * (strain - old.plasticStrain);
  const increment = plasticIncrement(
    Math.abs(trial),
    initial + h * old.equivalentPlasticStrain,
    young + h
  );
  const equivalentPlasticStrain = old.equivalentPlasticStrain + increment;
  const plasticStrain = old.plasticStrain + Math.sign(trial) * increment;
  const elasticStrain = strain - plasticStrain;
  const yieldStress = initial + h * equivalentPlasticStrain;
  const stress = increment ? Math.sign(trial) * yieldStress : trial;
  const force = area * stress;
  const modulus = increment ? young * (h / (young + h)) : young;
  for (const [a, node] of nodes.entries()) {
    for (const i of axes) {
      const row = 3 * node + i;
      out.internal[row]! += (a === 0 ? -force : force) * axis[i]!;
      for (const [b, other] of nodes.entries()) {
        for (const j of axes)
          out.add(
            row,
            3 * other + j,
            (((a === b ? 1 : -1) * area) / length) * modulus * axis[i]! * axis[j]!
          );
      }
    }
  }
  out.elastic += 0.5 * e.volume * stress * elasticStrain;
  out.elements.push({
    type: 'truss',
    strain,
    elasticStrain,
    plasticStrain,
    stress,
    force,
    increment,
    equivalentPlasticStrain,
    yieldStress,
    vonMises: Math.abs(stress),
  });
}

function cellResponse(
  e: Extract<StructuralElement, { type: 'tetra' | 'hexa' }>,
  old: PointHistory,
  material: ResolvedPlasticMaterial,
  u: number[][],
  out?: PlasticAssembly
): PointResponse {
  const { nodes, volume, gradients, mu, lambda } = e;
  const { yieldStress: initial, hardening: h } = material;
  if (old.type !== e.type) throw new RangeError('Mismatched plastic history');
  if (material.druckerPrager || e.quadratic || e.hexa) {
    const alpha = scalar('equivalentPlasticStrain', old.equivalentPlasticStrain, 'nonNegative');
    const dilation = material.druckerPrager
      ? plasticDilation(
          material.druckerPrager,
          alpha,
          old.capPlasticStrain,
          old.tensionPlasticStrain
        )
      : 0;
    const p = old.plasticStrain;
    if (
      !Array.isArray(p) ||
      p.length !== 3 ||
      p.some((row) => !Array.isArray(row) || row.length !== 3 || !row.every(Number.isFinite)) ||
      p[0]![1] !== p[1]![0] ||
      p[0]![2] !== p[2]![0] ||
      p[1]![2] !== p[2]![1] ||
      Math.abs(p[0]![0]! + p[1]![1]! + p[2]![2]! - dilation) >
        1e-9 * Math.max(1, alpha, Math.abs(dilation))
    )
      throw new RangeError('Expected symmetric plastic strain with consistent dilation');
  }
  const strain = tensor((i, j) =>
    u.reduce((sum, ua, a) => {
      const g = gradients[a]!;
      return sum + 0.5 * (ua[i]! * g[j]! + ua[j]! * g[i]!);
    }, 0)
  );
  const trial = tensor((i, j) => strain[i]![j]! - old.plasticStrain[i]![j]!);
  const trace = axes.reduce((sum, i) => sum + trial[i]![i]!, 0);
  const bulk = lambda + (2 * mu) / 3;
  const deviator = tensor((i, j) => 2 * mu * (trial[i]![j]! - (i === j ? trace / 3 : 0)));
  const flat = deviator.flat();
  const q = Math.sqrt(1.5 * dot(flat, flat));
  const radius = initial + h * old.equivalentPlasticStrain;
  const cone =
    material.druckerPrager &&
    returnDruckerPrager(
      material.druckerPrager,
      initial,
      h,
      old.equivalentPlasticStrain,
      mu,
      bulk,
      q,
      bulk * trace,
      old.deviatoricPlasticWork,
      old.capPlasticStrain,
      old.tensionPlasticStrain,
      old.capPlasticWork
    );
  const increment = cone?.increment ?? plasticIncrement(q, radius, 3 * mu + h);
  const equivalentPlasticStrain = old.equivalentPlasticStrain + increment;
  const yieldStress = initial + h * equivalentPlasticStrain;
  const factor = cone?.factor ?? (increment ? yieldStress / q : 1);
  const zeroShear = cone ? cone.factor === 0 : false;
  const activeShear = cone ? cone.diagnostic.branch !== 'elastic' && !zeroShear : increment > 0;
  const direction = tensor((i, j) => (activeShear && q > 0 ? deviator[i]![j]! / q : 0));
  const dilation = cone?.dilation ?? 0;
  const plasticStrain = tensor(
    (i, j) =>
      old.plasticStrain[i]![j]! +
      ((1 - factor) * deviator[i]![j]!) / (2 * mu) +
      (i === j ? dilation / 3 : 0)
  );
  const elasticStrain = tensor((i, j) => strain[i]![j]! - plasticStrain[i]![j]!);
  const mean = cone?.diagnostic.meanStress ?? bulk * trace;
  const stress = tensor((i, j) => factor * deviator[i]![j]! + (i === j ? mean : 0));

  const result: PointResponse = {
    type: e.type,
    strain,
    elasticStrain,
    plasticStrain,
    stress,
    increment,
    equivalentPlasticStrain,
    yieldStress,
    vonMises: factor * q,
    ...(cone && { druckerPrager: cone.diagnostic }),
    ...(cone?.work !== undefined && { deviatoricPlasticWork: cone.work }),
    ...(cone?.capPlasticStrain !== undefined && { capPlasticStrain: cone.capPlasticStrain }),
    ...(cone?.capPlasticWork !== undefined && { capPlasticWork: cone.capPlasticWork }),
    ...(cone?.tensionPlasticStrain !== undefined && {
      tensionPlasticStrain: cone.tensionPlasticStrain,
    }),
  };
  if (!out) return result;

  // Differentiate pressure and deviator together on the cone. The two
  // mixed terms coincide under associated flow, preserving symmetry.
  const shear = mu * factor;
  const tangentBulk = cone?.tangentBulk ?? bulk;
  const meanFromShear = cone?.meanFromShear ?? 0;
  const shearFromVolume = cone?.shearFromVolume ?? 0;
  const projection =
    cone?.projection ?? (increment ? -3 * mu * ((3 * mu) / (3 * mu + h)) * (radius / q) : 0);
  const projections = gradients.map((g) => direction.map((row) => dot(row, g)));
  for (const [a, node] of nodes.entries()) {
    const x = gradients[a]!;
    for (const i of axes) out.internal[3 * node + i]! += volume * dot(stress[i]!, x);
    for (const [b, other] of nodes.entries()) {
      const y = gradients[b]!,
        xy = dot(x, y);
      for (const i of axes) {
        const row = 3 * node + i;
        for (const j of axes)
          out.add(
            row,
            3 * other + j,
            volume *
              ((tangentBulk - (2 * shear) / 3) * x[i]! * y[j]! +
                shear * (x[j]! * y[i]! + (i === j ? xy : 0)) +
                projection * projections[a]![i]! * projections[b]![j]! +
                meanFromShear * x[i]! * projections[b]![j]! +
                shearFromVolume * projections[a]![i]! * y[j]!)
          );
      }
    }
  }
  out.elastic += 0.5 * volume * dot(stress.flat(), elasticStrain.flat());
  return result;
}

function assemble(
  s: Plastic | SparsePlastic,
  u: Float64Array,
  history: readonly PlasticHistory[],
  add: Assembly['add']
): Omit<PlasticResponse, 'tangent'> {
  if (u.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  if (history.length !== s.elements.length) throw new RangeError('Mismatched plastic history');
  finite(u);
  const out: Assembly = {
    internal: new Float64Array(u.length),
    add,
    elastic: 0,
    hardening: 0,
    dissipated: 0,
    elements: [],
  };
  for (const [k, e] of s.elements.entries()) {
    const local = e.nodes.map((i) => Array.from(u.subarray(3 * i, 3 * i + 3)));
    const prior = history[k]!,
      material = s.materials[k]!;
    if (e.type === 'truss' && prior?.type === 'truss') {
      trussResponse(e, prior, material, local, out);
      const energy = plasticEnergy(material, out.elements[k]!, e.volume);
      out.hardening += energy.hardening;
      out.dissipated += energy.dissipated;
    } else if (e.type !== 'truss' && prior?.type === e.type) {
      // Remove a common translation once before evaluating all shape gradients.
      if (e.quadratic || e.hexa) {
        const origin = local[0]!;
        for (let a = 1; a < (e.hexa?.dimensions ? 8 : local.length); a++)
          local[a] = sub(local[a]!, origin);
        origin.fill(0);
      }
      out.elements.push(
        integratePlastic<PointHistory, PointResponse>(
          e,
          material,
          prior,
          out,
          (cell, old, target) => cellResponse(cell, old, material, local, target)
        )
      );
    } else throw new TypeError('Mismatched plastic history');
  }
  finite(out.internal);
  if (![out.elastic, out.dissipated, out.hardening].every(Number.isFinite))
    throw new RangeError('Non-finite plastic response');
  const { internal, elements, elastic, hardening, dissipated } = out;
  return { internal, elements, elastic, hardening, dissipated };
}

function evaluate(
  s: Plastic,
  u: Float64Array,
  history: readonly PlasticHistory[]
): PlasticResponse {
  const n = s.rest.length;
  const tangent = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const response = assemble(s, u, history, (i, j, value) => {
    tangent[i]![j]! += value;
  });
  if (!tangent.every((row) => row.every(Number.isFinite)))
    throw new RangeError('Non-finite plastic response');
  return { ...response, tangent };
}

/** Trial stress, strain, energy and tangent without advancing history. */
export function plasticResponse(
  s: Plastic,
  displacement: Float64Array = s.displacement
): PlasticResponse {
  return evaluate(s, displacement, s.history);
}

/** Trial return mapping and full CSR tangent without advancing plastic history. */
export function sparsePlasticResponse(
  s: SparsePlastic,
  displacement: Float64Array = s.displacement
): SparsePlasticResponse {
  const entries = new Triplets(s.rest.length);
  const response = assemble(s, displacement, s.history, (i, j, value) => entries.add(i, j, value));
  return { ...response, tangent: entries.finish() };
}

function solve(s: Plastic, options: SolidSolverOptions, dt?: number): SolidSolveResult {
  const { report, history } = solveNonlinear<readonly PlasticHistory[]>(
    s,
    {
      initial: s.history,
      previousLoad: s.previousLoad,
      prescribed: s.prescribed,
      evaluate: (trial, prior) => {
        const response = evaluate(s, trial, prior);
        return {
          internal: response.internal,
          tangent: response.tangent,
          history: response.elements,
        };
      },
    },
    options,
    dt
  );
  commit(s, history);
  return report;
}

function cellHistory(e: PointHistory): PointHistory {
  return {
    type: e.type,
    ...(e.deviatoricPlasticWork !== undefined && {
      deviatoricPlasticWork: e.deviatoricPlasticWork,
    }),
    ...(e.capPlasticStrain !== undefined && { capPlasticStrain: e.capPlasticStrain }),
    ...(e.capPlasticWork !== undefined && { capPlasticWork: e.capPlasticWork }),
    ...(e.tensionPlasticStrain !== undefined && { tensionPlasticStrain: e.tensionPlasticStrain }),
    plasticStrain: e.plasticStrain,
    equivalentPlasticStrain: e.equivalentPlasticStrain,
  };
}

function commit(s: Plastic | SparsePlastic, history: readonly PlasticHistory[]): void {
  s.history = history.map((e) =>
    e.type === 'truss'
      ? {
          type: 'truss',
          plasticStrain: e.plasticStrain,
          equivalentPlasticStrain: e.equivalentPlasticStrain,
        }
      : { ...cellHistory(e), ...(e.points && { points: e.points.map(cellHistory) }) }
  );
  s.previousLoad.set(s.load);
}

/** Ramp from the last converged loads and supports to the current targets. */
export function solvePlastic(s: Plastic, options: SolidSolverOptions = {}): SolidSolveResult {
  return solve(s, options);
}

/** Backward Euler dynamics with rate-independent plastic flow and constant applied loads. */
export function stepPlastic(
  s: Plastic,
  dt: number,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solve(s, options, dt);
}

function solveSparse(
  s: SparsePlastic,
  options: SparsePlasticSolverOptions,
  dt?: number
): SparsePlasticSolveResult {
  if (s.materials.some(hasNonsymmetricTangent)) {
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
  const { report, history } = solveSparseNonlinear<readonly PlasticHistory[]>(
    s,
    {
      initial: s.history,
      previousLoad: s.previousLoad,
      prescribed: s.prescribed,
      evaluate(trial, prior, add) {
        const { internal, elements } = assemble(s, trial, prior, add);
        return { internal, history: elements };
      },
    },
    options,
    dt
  );
  commit(s, history);
  return report;
}

/** Ramp loads and support targets from the previous accepted state using sparse tangents. */
export function solveSparsePlastic(
  s: SparsePlastic,
  options: SparsePlasticSolverOptions = {}
): SparsePlasticSolveResult {
  return solveSparse(s, options);
}

/** Sparse backward Euler dynamics with rate-independent plastic flow. */
export function stepSparsePlastic(
  s: SparsePlastic,
  dt: number,
  options: SparsePlasticSolverOptions = {}
): SparsePlasticSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSparse(s, options, dt);
}
