import { fields, finite, scalar } from './common';
import { barycentric } from './quadratic-tetra';
import {
  solveStatic,
  solveSparseStatic,
  stepSparseStructure,
  stepStructure,
  tetraStressAt,
  type Structure,
  type SparseStructure,
  type SparseSolverOptions,
} from './structure';
import { stepThermal, stepSparseThermal, type Thermal, type SparseThermal } from './thermal';

/** Isotropic coefficients and stress-free temperatures. Arrays follow element order. */
export interface ThermalExpansion {
  /** Linear coefficient in 1/K. */
  readonly coefficient: number | readonly number[];
  readonly referenceTemperature: number | readonly number[];
}
type Mechanical = Structure | SparseStructure;
type Field = Thermal | SparseThermal;

function check(s: Mechanical, t: Field, expansion: ThermalExpansion) {
  fields('thermal expansion', expansion, ['coefficient', 'referenceTemperature']);
  for (const property of [expansion.coefficient, expansion.referenceTemperature]) {
    if (
      typeof property !== 'number' &&
      (!Array.isArray(property) || property.length !== t.elements.length)
    )
      throw new RangeError('Expected scalar or one expansion property per element');
  }
  if (
    s.elements.length !== t.elements.length ||
    s.rest.length !== t.rest.length ||
    s.rest.some((v, i) => v !== t.rest[i]) ||
    s.elements.some(
      (e, i) =>
        e.type !== 'tetra' || e.quadratic || e.nodes.some((a, j) => a !== t.elements[i]!.nodes[j])
    )
  )
    throw new RangeError(
      'Thermoelasticity requires matching four-node tetrahedra in the same order'
    );
}

function strain(t: Field, i: number, expansion: ThermalExpansion, w: readonly number[]) {
  const value = (v: number | readonly number[]) =>
    scalar('expansion property', typeof v === 'number' ? v : v[i], 'finite');
  const ref = value(expansion.referenceTemperature);
  const dT = t.elements[i]!.nodes.reduce((sum, a, b) => sum + w[b]! * (t.temperature[a]! - ref), 0);
  return scalar('thermal strain', value(expansion.coefficient) * dT, 'finite');
}

const centroid = [0.25, 0.25, 0.25, 0.25];

/** Equivalent nodal expansion forces in N. Leaves the structural load vector untouched. */
export function thermalExpansionLoad(
  s: Mechanical,
  t: Field,
  expansion: ThermalExpansion
): Float64Array {
  check(s, t, expansion);
  const load = new Float64Array(s.load.length);
  for (const [i, e] of s.elements.entries()) {
    if (e.type !== 'tetra') throw new RangeError('Expected tetrahedron');
    const factor = e.volume * (3 * e.lambda + 2 * e.mu) * strain(t, i, expansion, centroid);
    for (const [a, node] of e.nodes.entries())
      for (let j = 0; j < 3; j++) load[3 * node + j]! += factor * e.gradients[a]![j]!;
  }
  return finite(load);
}

/** Total strain, elastic strain and stress with local thermal eigenstrain removed. */
export function thermoelasticStress(
  s: Mechanical,
  t: Field,
  index: number,
  expansion: ThermalExpansion,
  coordinates: readonly number[] = [0.25, 0.25, 0.25]
) {
  check(s, t, expansion);
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || e?.type !== 'tetra')
    throw new RangeError('Expected tetrahedron index');
  const thermalStrain = strain(t, index, expansion, barycentric(coordinates));
  const state = tetraStressAt(s, index, coordinates);
  const elasticStrain = state.strain.map((row) => row.slice());
  const correction = scalar('thermal stress', (3 * e.lambda + 2 * e.mu) * thermalStrain, 'finite');
  for (let j = 0; j < 3; j++) {
    elasticStrain[j]![j]! -= thermalStrain;
    state.stress[j]![j]! -= correction;
  }
  // A purely hydrostatic correction leaves the equivalent von Mises stress unchanged.
  return { ...state, elasticStrain, thermalStrain };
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

/** One-way backward Euler step. Commit both states only after both solves converge. */
export function stepThermoelastic(
  s: Mechanical,
  t: Field,
  dt: number,
  expansion: ThermalExpansion,
  options: { readonly thermal?: SparseSolverOptions; readonly structure?: SparseSolverOptions } = {}
) {
  fields('thermoelastic step', options, ['thermal', 'structure']);
  if (s.time !== t.time)
    throw new RangeError('Expected synchronized thermal and structural clocks');
  const trial = {
    ...t,
    temperature: t.temperature.slice(),
    reaction: t.reaction.slice(),
    rate: t.rate.slice(),
  };
  const thermal =
    trial.type === 'sparse-thermal'
      ? stepSparseThermal(trial, dt, 'backward-euler', options.thermal)
      : stepThermal(trial, dt);
  const thermalLoad = thermalExpansionLoad(s, trial, expansion);
  const load = finite(s.load.map((v, i) => v + thermalLoad[i]!));
  // The structural integrator publishes its buffers atomically. The clock
  // belongs to the temporary object and is copied only after success.
  const structure = { ...s, load };
  const linear =
    structure.type === 'sparse-structure'
      ? stepSparseStructure(structure, dt, 'backward-euler', options.structure)
      : stepStructure(structure, dt);
  s.time = structure.time;
  t.temperature.set(trial.temperature);
  t.reaction.set(trial.reaction);
  t.rate.set(trial.rate);
  t.time = trial.time;
  return { thermal, thermalLoad, ...(linear && { linear }) };
}
