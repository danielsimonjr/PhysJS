import { dot, sub } from '../collision/vector';
import { fields, finite, scalar } from './common';
import { hexaWeights, natural } from './hexahedron';
import { barycentric, tetraWeights } from './quadratic-tetra';
import {
  createSparseStructure,
  createStructure,
  hexaStressAt,
  solveSparseStatic,
  solveStatic,
  stepSparseStructure,
  stepStructure,
  tetraStressAt,
  type SparseSolveReport,
  type SparseSolverOptions,
  type SparseStructure,
  type Structure,
  type StructureIntegrator,
  type StructureOptions,
} from './structure';
import {
  createSparseThermal,
  createThermal,
  stepSparseThermal,
  stepThermal,
  type SparseThermal,
  type Thermal,
  type ThermalIntegrator,
  type ThermalOptions,
  type ThermalReport,
} from './thermal';

/** Isotropic coefficients and stress-free temperatures. Arrays follow element order. */
export interface ThermalExpansion {
  /** Linear coefficient in 1/K. */
  readonly coefficient: number | readonly number[];
  readonly referenceTemperature: number | readonly number[];
}

/** One-way or two-way (Gough–Joule) thermoelastic step options. */
export interface ThermoelasticStepOptions {
  readonly thermal?: SparseSolverOptions;
  readonly structure?: SparseSolverOptions;
  readonly thermalIntegrator?: ThermalIntegrator;
  readonly structureIntegrator?: StructureIntegrator;
  readonly coupling?: 'one-way' | 'two-way';
  /** Reference absolute temperature in K (finite, > 0). Required whenever two-way coupling is used. */
  readonly absoluteTemperature?: number | readonly number[];
  readonly maxCouplingIterations?: number;
  readonly couplingTolerance?: number;
}

/** Bundled options for scenario-backed dense or sparse thermoelastic models. */
export interface ThermoelasticOptions {
  readonly structure: StructureOptions;
  readonly thermal: ThermalOptions;
  readonly expansion: ThermalExpansion;
  readonly coupling?: 'one-way' | 'two-way';
  readonly absoluteTemperature?: number | readonly number[];
}

/** Return payload of `stepThermoelastic`. */
export interface ThermoelasticStepReport {
  readonly thermal: ThermalReport;
  readonly thermalLoad: Float64Array;
  readonly linear?: SparseSolveReport;
  readonly dissipation?: Float64Array;
  readonly couplingIterations?: number;
}

/** Axial strain, thermal strain, elastic strain, stress and force for a thermoelastic truss bar. */
export interface ThermoelasticTrussStress {
  readonly type: 'truss';
  readonly strain: number;
  readonly elasticStrain: number;
  readonly thermalStrain: number;
  readonly stress: number;
  readonly force: number;
}

/** Total strain, elastic strain and Cauchy stress with local thermal eigenstrain removed for a 3D continuum element. */
export interface ThermoelasticContinuumStress {
  readonly type: 'tetra' | 'hexa';
  readonly strain: number[][];
  readonly elasticStrain: number[][];
  readonly stress: number[][];
  readonly thermalStrain: number;
  readonly vonMises: number;
}

/** Discriminated thermoelastic stress result across truss, tetrahedron and hexahedron elements. */
export type ThermoelasticElementStress = ThermoelasticTrussStress | ThermoelasticContinuumStress;

/** Coupled dense thermoelastic model. */
export interface Thermoelastic {
  readonly type: 'thermoelastic';
  readonly structure: Structure;
  readonly thermal: Thermal;
  readonly expansion: ThermalExpansion;
  readonly coupling: 'one-way' | 'two-way';
  readonly absoluteTemperature?: number | readonly number[];
}

/** Coupled sparse thermoelastic model. */
export interface SparseThermoelastic {
  readonly type: 'sparse-thermoelastic';
  readonly structure: SparseStructure;
  readonly thermal: SparseThermal;
  readonly expansion: ThermalExpansion;
  readonly coupling: 'one-way' | 'two-way';
  readonly absoluteTemperature?: number | readonly number[];
}

type Mechanical = Structure | SparseStructure;
type Field = Thermal | SparseThermal;

function propertyAt(
  name: string,
  value: number | readonly number[],
  index: number,
  rule: 'finite' | 'positive' = 'finite'
) {
  return scalar(name, typeof value === 'number' ? value : value[index], rule);
}

function checkPropertyShape(value: number | readonly number[], count: number, message: string) {
  if (typeof value !== 'number' && (!Array.isArray(value) || value.length !== count))
    throw new RangeError(message);
}

function validateAbsoluteTemperature(
  value: number | readonly number[] | undefined,
  count: number
): number | readonly number[] {
  if (value === undefined)
    throw new RangeError('Expected positive finite absoluteTemperature in K');
  checkPropertyShape(value, count, 'Expected scalar or one absoluteTemperature per element');
  for (let i = 0; i < count; i++) propertyAt('absoluteTemperature', value, i, 'positive');
  return value;
}

function check(s: Mechanical, t: Field, expansion: ThermalExpansion) {
  fields('thermal expansion', expansion, ['coefficient', 'referenceTemperature']);
  checkPropertyShape(
    expansion.coefficient,
    t.elements.length,
    'Expected scalar or one expansion property per element'
  );
  checkPropertyShape(
    expansion.referenceTemperature,
    t.elements.length,
    'Expected scalar or one expansion property per element'
  );
  if (s.elements.length !== t.elements.length || s.rest.length < t.rest.length)
    throw new RangeError(
      'Thermoelasticity requires matching elements and physical node positions in the same order'
    );
  for (let i = 0; i < t.rest.length; i++) {
    if (s.rest[i] !== t.rest[i])
      throw new RangeError(
        'Thermoelasticity requires matching elements and physical node positions in the same order'
      );
  }
  for (const [i, e] of s.elements.entries()) {
    const te = t.elements[i]!;
    if (e.type !== te.type)
      throw new RangeError(
        'Thermoelasticity requires matching elements and physical node positions in the same order'
      );
    if (e.type === 'hexa' && e.enhancement)
      throw new RangeError('Thermoelasticity does not support enhancedStrain hexahedra');
    const physCount = e.type === 'hexa' && e.curvatureOffset !== undefined ? 8 : e.nodes.length;
    if (physCount !== te.nodes.length)
      throw new RangeError(
        'Thermoelasticity requires matching elements and physical node positions in the same order'
      );
    for (let j = 0; j < physCount; j++) {
      if (e.nodes[j] !== te.nodes[j])
        throw new RangeError(
          'Thermoelasticity requires matching elements and physical node positions in the same order'
        );
    }
    if (e.type === 'truss' && te.type === 'truss' && e.area !== te.area)
      throw new RangeError('Thermoelasticity requires matching truss cross-sectional areas');
  }
}

function deltaT(
  temperature: Float64Array,
  nodes: readonly number[],
  weights: readonly number[],
  ref: number
) {
  let sum = 0;
  for (let b = 0; b < nodes.length; b++) sum += weights[b]! * (temperature[nodes[b]!]! - ref);
  return sum;
}

const TET4_CENTROID = [0.25, 0.25, 0.25, 0.25];

function expansionLoadForTemperature(
  s: Mechanical,
  t: Field,
  temperature: Float64Array,
  expansion: ThermalExpansion
): Float64Array {
  const load = new Float64Array(s.load.length);
  for (const [i, e] of s.elements.entries()) {
    const te = t.elements[i]!;
    const alpha = propertyAt('expansion property', expansion.coefficient, i);
    const ref = propertyAt('expansion property', expansion.referenceTemperature, i);
    if (e.type === 'truss') {
      const dT = 0.5 * (temperature[te.nodes[0]!]! - ref + (temperature[te.nodes[1]!]! - ref));
      const f = scalar('thermal truss force', e.young * e.area * alpha * dT, 'finite');
      const [n0, n1] = e.nodes as [number, number];
      for (let j = 0; j < 3; j++) {
        const comp = f * e.axis[j]!;
        load[3 * n0 + j]! -= comp;
        load[3 * n1 + j]! += comp;
      }
    } else if (e.type === 'tetra' && !e.quadratic) {
      const dT = deltaT(temperature, te.nodes, TET4_CENTROID, ref);
      const factor = scalar(
        'thermal load factor',
        e.volume * (3 * e.lambda + 2 * e.mu) * alpha * dT,
        'finite'
      );
      for (const [a, node] of e.nodes.entries())
        for (let j = 0; j < 3; j++) load[3 * node + j]! += factor * e.gradients[a]![j]!;
    } else if (e.type === 'tetra' && e.quadratic && te.type === 'tetra') {
      const bulk3 = (3 * e.lambda + 2 * e.mu) * alpha;
      for (const mq of e.quadratic.integration) {
        const w = tetraWeights(barycentric(mq.coordinates!), true);
        const dT = deltaT(temperature, te.nodes, w, ref);
        const factor = mq.volume * bulk3 * dT;
        for (const [a, node] of e.nodes.entries())
          for (let j = 0; j < 3; j++) load[3 * node + j]! += factor * mq.gradients[a]![j]!;
      }
    } else if (e.type === 'hexa' && te.type === 'hexa') {
      const bulk3 = (3 * e.lambda + 2 * e.mu) * alpha;
      for (const mq of e.hexa.integration) {
        const w = hexaWeights(mq.coordinates, undefined, e.hexa.order);
        const dT = deltaT(temperature, te.nodes, w, ref);
        const factor = mq.volume * bulk3 * dT;
        for (const [a, node] of e.nodes.entries())
          for (let j = 0; j < 3; j++) load[3 * node + j]! += factor * mq.gradients[a]![j]!;
      }
    }
  }
  return finite(load);
}

/** Equivalent nodal expansion forces in N. Leaves the structural load vector untouched. */
export function thermalExpansionLoad(
  s: Mechanical,
  t: Field,
  expansion: ThermalExpansion
): Float64Array {
  check(s, t, expansion);
  return expansionLoadForTemperature(s, t, t.temperature, expansion);
}

/**
 * Gough–Joule nodal thermal power in W: q_GJ = -T0 * L^T * v.
 * Extension (positive volumetric/axial strain rate) cools materials with α > 0; compression heats them.
 */
export function thermoelasticDissipation(
  s: Mechanical,
  t: Field,
  velocity: Float64Array,
  expansion: ThermalExpansion,
  absoluteTemperature: number | readonly number[]
): Float64Array {
  check(s, t, expansion);
  if (velocity.length !== s.velocity.length)
    throw new RangeError('Expected one velocity per structural degree of freedom');
  finite(velocity);
  validateAbsoluteTemperature(absoluteTemperature, t.elements.length);
  const power = new Float64Array(t.temperature.length);
  for (const [i, e] of s.elements.entries()) {
    const te = t.elements[i]!;
    const alpha = propertyAt('expansion property', expansion.coefficient, i);
    const T0 = propertyAt('absoluteTemperature', absoluteTemperature, i, 'positive');
    if (e.type === 'truss') {
      const [n0, n1] = e.nodes as [number, number];
      const dv = [
        velocity[3 * n1]! - velocity[3 * n0]!,
        velocity[3 * n1 + 1]! - velocity[3 * n0 + 1]!,
        velocity[3 * n1 + 2]! - velocity[3 * n0 + 2]!,
      ];
      const q = -0.5 * T0 * e.young * e.area * alpha * dot(e.axis, dv);
      power[te.nodes[0]!]! += q;
      power[te.nodes[1]!]! += q;
    } else if (e.type === 'tetra' && !e.quadratic) {
      let divV = 0;
      for (const [a, node] of e.nodes.entries()) {
        const g = e.gradients[a]!;
        divV +=
          g[0]! * velocity[3 * node]! +
          g[1]! * velocity[3 * node + 1]! +
          g[2]! * velocity[3 * node + 2]!;
      }
      const q = -0.25 * T0 * e.volume * (3 * e.lambda + 2 * e.mu) * alpha * divV;
      for (const node of te.nodes) power[node]! += q;
    } else if (e.type === 'tetra' && e.quadratic && te.type === 'tetra') {
      const coeff = -T0 * (3 * e.lambda + 2 * e.mu) * alpha;
      for (const mq of e.quadratic.integration) {
        const w = tetraWeights(barycentric(mq.coordinates!), true);
        let divV = 0;
        for (const [a, node] of e.nodes.entries()) {
          const g = mq.gradients[a]!;
          divV +=
            g[0]! * velocity[3 * node]! +
            g[1]! * velocity[3 * node + 1]! +
            g[2]! * velocity[3 * node + 2]!;
        }
        const factor = mq.volume * coeff * divV;
        for (const [b, node] of te.nodes.entries()) power[node]! += factor * w[b]!;
      }
    } else if (e.type === 'hexa' && te.type === 'hexa') {
      const coeff = -T0 * (3 * e.lambda + 2 * e.mu) * alpha;
      for (const mq of e.hexa.integration) {
        const w = hexaWeights(mq.coordinates, undefined, e.hexa.order);
        let divV = 0;
        for (const [a, node] of e.nodes.entries()) {
          const g = mq.gradients[a]!;
          divV +=
            g[0]! * velocity[3 * node]! +
            g[1]! * velocity[3 * node + 1]! +
            g[2]! * velocity[3 * node + 2]!;
        }
        const factor = mq.volume * coeff * divV;
        for (const [b, node] of te.nodes.entries()) power[node]! += factor * w[b]!;
      }
    }
  }
  return finite(power);
}

/**
 * Total strain, elastic strain and stress with local thermal eigenstrain removed
 * across any element family (`truss`, `tetra` order 1/2, or `hexa` order 1/2).
 */
export function thermoelasticElementStress(
  s: Mechanical,
  t: Field,
  index: number,
  expansion: ThermalExpansion,
  coordinates?: number | readonly number[]
): ThermoelasticElementStress {
  check(s, t, expansion);
  const e = s.elements[index];
  const te = t.elements[index];
  if (!Number.isSafeInteger(index) || !e || !te)
    throw new RangeError('Expected valid thermoelastic element index');
  const alpha = propertyAt('expansion property', expansion.coefficient, index);
  const ref = propertyAt('expansion property', expansion.referenceTemperature, index);

  if (e.type === 'truss') {
    const xi =
      coordinates === undefined
        ? 0.5
        : typeof coordinates === 'number'
          ? coordinates
          : Array.isArray(coordinates) && coordinates.length === 1
            ? coordinates[0]!
            : NaN;
    if (!Number.isFinite(xi) || xi < 0 || xi > 1)
      throw new RangeError('Point outside truss element');
    const u0 = Array.from(s.displacement.subarray(3 * e.nodes[0]!, 3 * e.nodes[0]! + 3));
    const u1 = Array.from(s.displacement.subarray(3 * e.nodes[1]!, 3 * e.nodes[1]! + 3));
    const totalStrain = dot(sub(u1, u0), e.axis) / e.length;
    const dT = 0.5 * (t.temperature[te.nodes[0]!]! - ref + (t.temperature[te.nodes[1]!]! - ref));
    const thermalStrain = scalar('thermal strain', alpha * dT, 'finite');
    const elasticStrain = scalar('elastic strain', totalStrain - thermalStrain, 'finite');
    const stress = scalar('thermal stress', e.young * elasticStrain, 'finite');
    return {
      type: 'truss',
      strain: totalStrain,
      elasticStrain,
      thermalStrain,
      stress,
      force: scalar('truss force', stress * e.area, 'finite'),
    };
  }

  return continuumThermoStress(s, t, index, expansion, coordinates);
}

function continuumThermoStress(
  s: Mechanical,
  t: Field,
  index: number,
  expansion: ThermalExpansion,
  coordinates?: number | readonly number[]
): ThermoelasticContinuumStress {
  const e = s.elements[index];
  const te = t.elements[index];
  if (!Number.isSafeInteger(index) || !e || !te || e.type === 'truss')
    throw new RangeError('Expected continuum tetrahedron or hexahedron index');
  const alpha = propertyAt('expansion property', expansion.coefficient, index);
  const ref = propertyAt('expansion property', expansion.referenceTemperature, index);

  if (e.type === 'tetra') {
    const coords = coordinates === undefined ? [0.25, 0.25, 0.25] : coordinates;
    if (typeof coords === 'number') throw new RangeError('Expected tetrahedral coordinates');
    const l = barycentric(coords);
    const w = tetraWeights(l, !!e.quadratic);
    const thermalStrain = scalar(
      'thermal strain',
      alpha * deltaT(t.temperature, te.nodes, w, ref),
      'finite'
    );
    const state = tetraStressAt(s, index, coords);
    const elasticStrain = state.strain.map((row) => row.slice());
    const correction = scalar(
      'thermal stress',
      (3 * e.lambda + 2 * e.mu) * thermalStrain,
      'finite'
    );
    for (let j = 0; j < 3; j++) {
      elasticStrain[j]![j]! -= thermalStrain;
      state.stress[j]![j]! -= correction;
    }
    return { ...state, elasticStrain, thermalStrain };
  }

  const coords = coordinates === undefined ? [0, 0, 0] : coordinates;
  if (typeof coords === 'number') throw new RangeError('Expected natural coordinates');
  const x = natural(coords);
  const w = hexaWeights(x, undefined, e.hexa.order);
  const thermalStrain = scalar(
    'thermal strain',
    alpha * deltaT(t.temperature, te.nodes, w, ref),
    'finite'
  );
  const state = hexaStressAt(s, index, coords);
  const elasticStrain = state.strain.map((row) => row.slice());
  const correction = scalar('thermal stress', (3 * e.lambda + 2 * e.mu) * thermalStrain, 'finite');
  for (let j = 0; j < 3; j++) {
    elasticStrain[j]![j]! -= thermalStrain;
    state.stress[j]![j]! -= correction;
  }
  return { ...state, elasticStrain, thermalStrain };
}

/** Total strain, elastic strain and stress with local thermal eigenstrain removed for a 3D solid element. */
export function thermoelasticStress(
  s: Mechanical,
  t: Field,
  index: number,
  expansion: ThermalExpansion,
  coordinates?: readonly number[]
): ThermoelasticContinuumStress {
  check(s, t, expansion);
  return continuumThermoStress(s, t, index, expansion, coordinates);
}

/** Structural equilibrium at the current temperature with external and expansion loads. */
export function solveThermoelastic(
  s: Mechanical,
  t: Field,
  expansion: ThermalExpansion,
  options: SparseSolverOptions = {}
) {
  const thermalLoad = thermalExpansionLoad(s, t, expansion);
  const load = finite(s.load.map((v, i) => v + thermalLoad[i]!));
  if (s.type === 'sparse-structure')
    return { thermalLoad, linear: solveSparseStatic({ ...s, load }, options) };
  solveStatic({ ...s, load });
  return { thermalLoad };
}

/** Construct a validated dense coupled thermoelastic model. */
export function createThermoelastic(options: ThermoelasticOptions): Thermoelastic {
  fields('thermoelastic', options, [
    'structure',
    'thermal',
    'expansion',
    'coupling',
    'absoluteTemperature',
  ]);
  const coupling = options.coupling ?? 'one-way';
  if (coupling !== 'one-way' && coupling !== 'two-way')
    throw new RangeError('Expected one-way or two-way thermoelastic coupling');
  const structure = createStructure(options.structure);
  const thermal = createThermal(options.thermal);
  check(structure, thermal, options.expansion);
  if (coupling === 'two-way' || options.absoluteTemperature !== undefined) {
    validateAbsoluteTemperature(options.absoluteTemperature, thermal.elements.length);
  }
  return {
    type: 'thermoelastic',
    structure,
    thermal,
    expansion: options.expansion,
    coupling,
    ...(options.absoluteTemperature !== undefined && {
      absoluteTemperature: options.absoluteTemperature,
    }),
  };
}

/** Construct a validated sparse coupled thermoelastic model. */
export function createSparseThermoelastic(options: ThermoelasticOptions): SparseThermoelastic {
  fields('thermoelastic', options, [
    'structure',
    'thermal',
    'expansion',
    'coupling',
    'absoluteTemperature',
  ]);
  const coupling = options.coupling ?? 'one-way';
  if (coupling !== 'one-way' && coupling !== 'two-way')
    throw new RangeError('Expected one-way or two-way thermoelastic coupling');
  const structure = createSparseStructure(options.structure);
  const thermal = createSparseThermal(options.thermal);
  check(structure, thermal, options.expansion);
  if (coupling === 'two-way' || options.absoluteTemperature !== undefined) {
    validateAbsoluteTemperature(options.absoluteTemperature, thermal.elements.length);
  }
  return {
    type: 'sparse-thermoelastic',
    structure,
    thermal,
    expansion: options.expansion,
    coupling,
    ...(options.absoluteTemperature !== undefined && {
      absoluteTemperature: options.absoluteTemperature,
    }),
  };
}

function norm2(a: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i]! * a[i]!;
  return Math.sqrt(sum);
}

function diffNorm2(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i]! - b[i]!;
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/**
 * Advance coupled thermoelasticity by `dt` seconds.
 * Accepts either a bundled `Thermoelastic` / `SparseThermoelastic` model (reading its stored
 * `coupling` and `absoluteTemperature` by default) or separate `(structure, thermal, dt, expansion, options?)`.
 * Supports one-way staggered stepping (default) and Aitken-accelerated two-way Gough–Joule coupling,
 * committing both mechanical and thermal states atomically only after full convergence.
 */
export function stepThermoelastic(
  model: Thermoelastic | SparseThermoelastic,
  dt: number,
  options?: ThermoelasticStepOptions
): ThermoelasticStepReport;
export function stepThermoelastic(
  s: Mechanical,
  t: Field,
  dt: number,
  expansion: ThermalExpansion,
  options?: ThermoelasticStepOptions
): ThermoelasticStepReport;
export function stepThermoelastic(
  sOrModel: Mechanical | Thermoelastic | SparseThermoelastic,
  tOrDt: Field | number,
  dtOrOptions?: number | ThermoelasticStepOptions,
  expansionArg?: ThermalExpansion,
  optionsArg: ThermoelasticStepOptions = {}
): ThermoelasticStepReport {
  let s: Mechanical;
  let t: Field;
  let dt: number;
  let expansion: ThermalExpansion;
  let options: ThermoelasticStepOptions;
  let defaultCoupling: 'one-way' | 'two-way' = 'one-way';
  let defaultAbsoluteTemperature: number | readonly number[] | undefined;

  if (
    sOrModel &&
    (sOrModel.type === 'thermoelastic' || sOrModel.type === 'sparse-thermoelastic')
  ) {
    if (expansionArg !== undefined)
      throw new RangeError('Unexpected extra arguments for bundled thermoelastic model');
    s = sOrModel.structure;
    t = sOrModel.thermal;
    dt = tOrDt as number;
    expansion = sOrModel.expansion;
    options = (dtOrOptions as ThermoelasticStepOptions | undefined) ?? {};
    defaultCoupling = sOrModel.coupling;
    defaultAbsoluteTemperature = sOrModel.absoluteTemperature;
  } else {
    s = sOrModel as Mechanical;
    t = tOrDt as Field;
    dt = dtOrOptions as number;
    expansion = expansionArg as ThermalExpansion;
    options = optionsArg;
  }

  fields('thermoelastic step', options, [
    'thermal',
    'structure',
    'thermalIntegrator',
    'structureIntegrator',
    'coupling',
    'absoluteTemperature',
    'maxCouplingIterations',
    'couplingTolerance',
  ]);
  const thermalMethod = options.thermalIntegrator ?? 'backward-euler';
  const structureMethod = options.structureIntegrator ?? 'backward-euler';
  const coupling = options.coupling ?? defaultCoupling;
  if (coupling !== 'one-way' && coupling !== 'two-way')
    throw new RangeError('Expected one-way or two-way thermoelastic coupling');
  if (s.time !== t.time)
    throw new RangeError('Expected synchronized thermal and structural clocks');
  check(s, t, expansion);

  const midpointTemp = (endT: Float64Array) => {
    if (structureMethod !== 'implicit-midpoint') return endT;
    const mid = new Float64Array(endT.length);
    for (let i = 0; i < endT.length; i++) mid[i] = 0.5 * (t.temperature[i]! + endT[i]!);
    return mid;
  };

  if (coupling === 'one-way') {
    if (options.absoluteTemperature !== undefined) {
      validateAbsoluteTemperature(options.absoluteTemperature, t.elements.length);
    }
    const trial = {
      ...t,
      temperature: t.temperature.slice(),
      reaction: t.reaction.slice(),
      rate: t.rate.slice(),
    };
    const thermal =
      trial.type === 'sparse-thermal'
        ? stepSparseThermal(trial, dt, thermalMethod, options.thermal)
        : stepThermal(trial, dt, thermalMethod);
    const thermalLoad = expansionLoadForTemperature(
      s,
      trial,
      midpointTemp(trial.temperature),
      expansion
    );
    const load = finite(s.load.map((v, i) => v + thermalLoad[i]!));
    const structure = { ...s, load };
    const linear =
      structure.type === 'sparse-structure'
        ? stepSparseStructure(structure, dt, structureMethod, options.structure)
        : stepStructure(structure, dt, structureMethod);
    s.time = structure.time;
    t.temperature.set(trial.temperature);
    t.reaction.set(trial.reaction);
    t.rate.set(trial.rate);
    t.time = trial.time;
    return { thermal, thermalLoad, ...(linear && { linear }) };
  }

  // Two-way Gough–Joule coupling via Aitken-accelerated fixed-point iteration on trial copies.
  const dtValid = scalar('dt', dt);
  const invDt = scalar('inverse time step', 1 / dtValid);
  const maxIter = options.maxCouplingIterations ?? 20;
  if (!Number.isSafeInteger(maxIter) || maxIter < 1)
    throw new RangeError('Expected positive integer maxCouplingIterations');
  const tol = options.couplingTolerance ?? 1e-10;
  scalar('couplingTolerance', tol);
  const T0 = validateAbsoluteTemperature(
    options.absoluteTemperature ?? defaultAbsoluteTemperature,
    t.elements.length
  );

  let uGuess = s.displacement.slice();
  let prevRes: Float64Array | undefined;
  let omega = 1;
  let prevT = t.temperature.slice();

  for (let iter = 1; iter <= maxIter; iter++) {
    const vEff = new Float64Array(uGuess.length);
    for (let i = 0; i < uGuess.length; i++) vEff[i] = (uGuess[i]! - s.displacement[i]!) * invDt;
    const dissipation = thermoelasticDissipation(s, t, vEff, expansion, T0);
    const tLoad = finite(t.load.map((v, i) => v + dissipation[i]!));
    const trialT = {
      ...t,
      load: tLoad,
      temperature: t.temperature.slice(),
      reaction: t.reaction.slice(),
      rate: t.rate.slice(),
    };
    const thermal =
      trialT.type === 'sparse-thermal'
        ? stepSparseThermal(trialT, dtValid, thermalMethod, options.thermal)
        : stepThermal(trialT, dtValid, thermalMethod);

    const thermalLoad = expansionLoadForTemperature(
      s,
      trialT,
      midpointTemp(trialT.temperature),
      expansion
    );
    const sLoad = finite(s.load.map((v, i) => v + thermalLoad[i]!));
    const trialS = {
      ...s,
      load: sLoad,
      displacement: s.displacement.slice(),
      velocity: s.velocity.slice(),
      reaction: s.reaction.slice(),
    };
    const linear =
      trialS.type === 'sparse-structure'
        ? stepSparseStructure(trialS, dtValid, structureMethod, options.structure)
        : stepStructure(trialS, dtValid, structureMethod);

    const res = new Float64Array(uGuess.length);
    for (let i = 0; i < res.length; i++) res[i] = trialS.displacement[i]! - uGuess[i]!;
    const uErr = norm2(res);
    const tErr = diffNorm2(trialT.temperature, prevT);
    const uScale = 1 + norm2(trialS.displacement);
    const tScale = 1 + norm2(trialT.temperature);

    if (uErr <= tol * uScale && (iter > 1 || uErr === 0) && tErr <= tol * tScale) {
      s.displacement.set(trialS.displacement);
      s.velocity.set(trialS.velocity);
      s.reaction.set(trialS.reaction);
      s.time = trialS.time;
      t.temperature.set(trialT.temperature);
      t.reaction.set(trialT.reaction);
      t.rate.set(trialT.rate);
      t.time = trialT.time;
      return {
        thermal,
        thermalLoad,
        dissipation,
        couplingIterations: iter,
        ...(linear && { linear }),
      };
    }

    if (prevRes) {
      let drNorm2 = 0;
      let dotPrev = 0;
      for (let i = 0; i < res.length; i++) {
        const dr = res[i]! - prevRes[i]!;
        drNorm2 += dr * dr;
        dotPrev += prevRes[i]! * dr;
      }
      if (drNorm2 > 1e-30) {
        const nextOmega = (-omega * dotPrev) / drNorm2;
        if (Number.isFinite(nextOmega)) omega = Math.max(1e-3, Math.min(1.5, nextOmega));
      }
    }
    const nextU = new Float64Array(uGuess.length);
    for (let i = 0; i < nextU.length; i++) nextU[i] = uGuess[i]! + omega * res[i]!;
    prevRes = res;
    prevT = trialT.temperature;
    uGuess = nextU;
  }

  throw new RangeError(
    `Two-way thermoelastic coupling did not converge within ${maxIter} iterations`
  );
}
