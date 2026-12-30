import {
  choFactor,
  choSolve,
  electricConstant,
  type CsrMatrix,
} from '@danielsimonjr/mathts-functions';
import { dot, length } from '../collision/vector';
import { fields, finite, scalar, vector } from './common';
import {
  scalarIndices,
  scalarMesh,
  denseScalarMatrix,
  scalarTensor,
  addScalarBlock,
  type ScalarMatrix,
} from './scalar-tetra';
import {
  solveFree,
  Triplets,
  SparseSolveError,
  type SparseSolverOptions,
  type SparseSolveReport,
} from './sparse-solver';

/** Dielectric mesh vertex. Charges are in C and positions in m. */
export interface ElectrostaticNode {
  readonly position: readonly number[];
  /** Additional, externally applied point charge. */
  readonly charge?: number;
}

/** Linear dielectric. Supply either absolute permittivity in F/m or relative permittivity.
 * A tensor is symmetric positive definite and expressed in fixed world axes. */
export type ElectrostaticElement = {
  readonly nodes: readonly number[];
  /** Free volume charge density in C/m³. */
  readonly chargeDensity?: number;
} & (
  | { readonly permittivity: number | ScalarMatrix; readonly relativePermittivity?: never }
  | { readonly relativePermittivity: number | ScalarMatrix; readonly permittivity?: never }
);

/** Prescribed free surface charge on one exterior face. */
export interface ElectrostaticSurface {
  readonly nodes: readonly number[];
  /** C/m². Positive charge injects electric displacement into the dielectric. */
  readonly chargeDensity: number;
}

/** Ideal equipotential group. Specify voltage (V), or total conductor charge (C) for a floating group. */
export type ElectrostaticElectrode = { readonly nodes: readonly number[] } & (
  | { readonly potential: number; readonly charge?: never }
  | { readonly charge: number; readonly potential?: never }
);

/** Static dielectric Poisson problem. Unspecified exterior faces are insulating. */
export interface ElectrostaticOptions {
  readonly nodes: readonly ElectrostaticNode[];
  readonly elements: readonly ElectrostaticElement[];
  readonly electrodes: readonly ElectrostaticElectrode[];
  readonly surfaces?: readonly ElectrostaticSurface[];
  /** Conversion factor in F/m for relative permittivity, default MathTS electricConstant. */
  readonly vacuumPermittivity?: number;
}

interface ElementData {
  readonly nodes: readonly number[];
  readonly volume: number;
  readonly gradients: ScalarMatrix;
  readonly permittivity: ScalarMatrix;
}

/** Constrained finite-element system. Only the source and drive arrays should be edited between solves. */
export interface Electrostatic {
  readonly type: 'electrostatic';
  readonly rest: Float64Array;
  readonly vacuumPermittivity: number;
  readonly elements: readonly ElementData[];
  readonly surfaces: readonly { readonly nodes: readonly number[]; readonly area: number }[];
  readonly electrodes: readonly {
    readonly nodes: readonly number[];
    readonly mode: 'driven' | 'floating';
  }[];
  /** Group index per vertex. Electrode groups precede independent vertices. */
  readonly group: Int32Array;
  /** Index of a driven reference electrode in each group's connected component. */
  readonly reference: Int32Array;
  readonly free: readonly number[];
  /** Group capacitance operator divided by vacuumPermittivity, in m. */
  readonly operator: ScalarMatrix;
  /** Voltages on driven groups. Leave floating entries zero. */
  readonly drivenPotential: Float64Array;
  /** Total charges on floating groups in C. Leave driven entries zero. */
  readonly floatingCharge: Float64Array;
  /** External concentrated charges in C. */
  readonly nodeCharge: Float64Array;
  /** Element and exterior face sources in C/m³ and C/m² respectively. */
  readonly volumeChargeDensity: Float64Array;
  readonly surfaceChargeDensity: Float64Array;
  /** Last accepted nodal potentials in V. */
  readonly potential: Float64Array;
  /** Potentials relative to each component's voltage reference.
   * Retains small differences even when the absolute values round to a common voltage. */
  readonly relativePotential: Float64Array;
  /** Individual conductor charges in C at electrode vertices, zero elsewhere. */
  readonly reaction: Float64Array;
}

/** CSR dielectric system. */
export interface SparseElectrostatic extends Omit<Electrostatic, 'type' | 'operator'> {
  readonly type: 'sparse-electrostatic';
  readonly operator: CsrMatrix;
}
type System = Electrostatic | SparseElectrostatic;

function assemble<M extends ScalarMatrix | CsrMatrix>(
  options: ElectrostaticOptions,
  matrix: (n: number) => { add(i: number, j: number, x: number): void; finish(): M }
) {
  fields('electrostatic', options, [
    'nodes',
    'elements',
    'surfaces',
    'electrodes',
    'vacuumPermittivity',
  ]);
  const {
    nodes,
    elements,
    electrodes,
    surfaces = [],
    vacuumPermittivity = electricConstant.toNumeric('F/m'),
  } = options;
  if (
    !Array.isArray(nodes) ||
    !nodes.length ||
    !Array.isArray(elements) ||
    !elements.length ||
    !Array.isArray(electrodes) ||
    !electrodes.length ||
    !Array.isArray(surfaces)
  )
    throw new RangeError('Expected a dielectric mesh and at least one electrode');
  const epsilon = scalar('vacuumPermittivity', vacuumPermittivity);
  const n = nodes.length;
  const rest = new Float64Array(n * 3),
    nodeCharge = new Float64Array(n),
    potential = new Float64Array(n),
    volumeChargeDensity = new Float64Array(elements.length),
    surfaceChargeDensity = new Float64Array(surfaces.length);
  const points: number[][] = [];
  for (const [i, node] of nodes.entries()) {
    fields('electrostatic node', node, ['position', 'charge']);
    const p = vector('position', node.position);
    points.push(p);
    rest.set(p, i * 3);
    if (node.charge !== undefined) nodeCharge[i] = scalar('charge', node.charge, 'finite');
  }
  const group = new Int32Array(n).fill(-1),
    drivenPotential = new Float64Array(electrodes.length),
    floatingCharge = new Float64Array(electrodes.length);
  const anchors: number[] = [],
    free: number[] = [];
  const conductors: { nodes: number[]; mode: 'driven' | 'floating' }[] = [];
  for (const [i, e] of electrodes.entries()) {
    fields('electrode', e, ['nodes', 'potential', 'charge']);
    if ((e.potential === undefined) === (e.charge === undefined))
      throw new RangeError('Specify either potential or charge for each electrode');
    const ids = scalarIndices(e.nodes, n);
    if (e.potential !== undefined) {
      drivenPotential[i] = scalar('potential', e.potential, 'finite');
      anchors.push(ids[0]!);
    } else {
      floatingCharge[i] = scalar('floating charge', e.charge, 'finite');
      free.push(i);
    }
    for (const id of ids) {
      if (group[id] !== -1) throw new RangeError('Electrode groups must be disjoint');
      group[id] = i;
      potential[id] = drivenPotential[i]!;
    }
    conductors.push({ nodes: ids, mode: e.potential === undefined ? 'floating' : 'driven' });
  }
  let count = electrodes.length;
  for (let i = 0; i < n; i++)
    if (group[i] === -1) {
      free.push(count);
      group[i] = count++;
    }
  const mesh = scalarMesh(points),
    op = matrix(count),
    data: ElementData[] = [];
  for (const [i, e] of elements.entries()) {
    fields('dielectric', e, ['nodes', 'chargeDensity', 'permittivity', 'relativePermittivity']);
    const geometry = mesh.tetra(e.nodes);
    if ((e.permittivity === undefined) === (e.relativePermittivity === undefined))
      throw new RangeError('Specify either absolute or relative permittivity');
    const relative = e.relativePermittivity !== undefined;
    const tensor = scalarTensor('permittivity', relative ? e.relativePermittivity : e.permittivity);
    const D = relative
      ? tensor.map((row) => row.map((v) => scalar('absolute permittivity', v * epsilon, 'finite')))
      : tensor;
    const normalized = relative
      ? tensor
      : tensor.map((row) => row.map((v) => scalar('relative permittivity', v / epsilon, 'finite')));
    for (let j = 0; j < 3; j++)
      if (!(D[j]![j]! > 0 && normalized[j]![j]! > 0))
        throw new RangeError('Permittivity underflow');
    if (e.chargeDensity !== undefined)
      volumeChargeDensity[i] = scalar('volume charge density', e.chargeDensity, 'finite');
    // Integrate in the constrained basis, summing shape gradients for
    // vertices on one electrode. A constant-potential tetra contributes zero.
    const local = new Map<number, number[]>();
    for (const [a, id] of geometry.nodes.entries()) {
      const j = group[id]!;
      const g = local.get(j) ?? [0, 0, 0];
      for (let k = 0; k < 3; k++) g[k]! += geometry.gradients[a]![k]!;
      local.set(j, g);
    }
    if (local.size > 1)
      addScalarBlock(op, [...local.keys()], geometry.volume, [...local.values()], normalized);
    data.push({ ...geometry, permittivity: D });
  }
  const faces: { nodes: number[]; area: number }[] = [];
  for (const [i, f] of surfaces.entries()) {
    fields('electrostatic surface', f, ['nodes', 'chargeDensity']);
    faces.push(mesh.boundary(f.nodes));
    surfaceChargeDensity[i] = scalar('surface charge density', f.chargeDensity, 'finite');
  }
  for (const e of conductors) mesh.join(e.nodes);
  const offsets = mesh.references(anchors);
  if (offsets.includes(-1))
    throw new RangeError('Every electrically connected component needs a driven electrode');
  const reference = new Int32Array(count);
  for (const [i, id] of group.entries()) reference[id] = group[offsets[i]!]!;
  return {
    rest,
    elements: data,
    electrodes: conductors,
    surfaces: faces,
    group,
    reference,
    free,
    operator: op.finish(),
    vacuumPermittivity: epsilon,
    drivenPotential,
    floatingCharge,
    nodeCharge,
    volumeChargeDensity,
    surfaceChargeDensity,
    potential,
    relativePotential: finite(potential.map((v, i) => v - drivenPotential[reference[group[i]!]!]!)),
    reaction: new Float64Array(n),
  };
}

/** Assemble an electrostatic problem with dense group matrices. */
export function createElectrostatic(options: ElectrostaticOptions): Electrostatic {
  return { type: 'electrostatic', ...assemble(options, denseScalarMatrix) };
}
/** Assemble an electrostatic problem directly into CSR. */
export function createSparseElectrostatic(options: ElectrostaticOptions): SparseElectrostatic {
  return { type: 'sparse-electrostatic', ...assemble(options, (n) => new Triplets(n)) };
}

/** External nodal charges in C before adding electrode reactions. */
export function appliedElectrostaticCharge(s: System): Float64Array {
  const q = s.nodeCharge.slice();
  for (const [j, e] of s.elements.entries()) {
    const share = (s.volumeChargeDensity[j]! * e.volume) / 4;
    for (const i of e.nodes) q[i]! += share;
  }
  for (const [j, f] of s.surfaces.entries()) {
    const share = (s.surfaceChargeDensity[j]! * f.area) / 3;
    for (const i of f.nodes) q[i]! += share;
  }
  return finite(q);
}

/** Constant electric field E (V/m), displacement D (C/m²) and stored energy (J). */
export function electrostaticResponse(s: System, index: number) {
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || !e) throw new RangeError('Expected dielectric element index');
  const ref = s.relativePotential[e.nodes[0]!]!;
  const field = [0, 1, 2].map((k) =>
    scalar(
      'electric field',
      e.nodes.reduce((v, i, a) => v - e.gradients[a]![k]! * (s.relativePotential[i]! - ref), 0),
      'finite'
    )
  );
  const displacement = e.permittivity.map((row) =>
    scalar('electric displacement', dot(row, field), 'finite')
  );
  const energyDensity = scalar('energy density', dot(field, displacement) / 2, 'nonNegative');
  const energy = scalar('stored energy', e.volume * energyDensity, 'nonNegative');
  return { field, displacement, energyDensity, energy };
}

/** Nodal configurational loads (N) for a deformation of the dielectric mesh.
 * Hold world-axis dielectric properties and externally assembled nodal charges fixed. */
export function electrostaticForces(s: System): Float64Array {
  const loads = new Float64Array(s.rest.length);
  for (const [a, e] of s.elements.entries()) {
    const { field, displacement, energy } = electrostaticResponse(s, a);
    for (const [b, i] of e.nodes.entries()) {
      const g = e.gradients[b]!,
        flux = e.volume * dot(displacement, g);
      // Shape derivative of field coenergy at fixed nodal potential.
      for (let k = 0; k < 3; k++) loads[i * 3 + k]! += energy * g[k]! - field[k]! * flux;
    }
  }
  return finite(loads);
}

/** Physical charge balance and conductor readings for a static field solution. */
export interface ElectrostaticReport {
  /** Total dielectric field energy in J. */
  readonly energy: number;
  /** Prescribed charge in C, excluding conductor charges. */
  readonly appliedCharge: number;
  /** Electrode potentials in V and net conductor charges in C, in declaration order. */
  readonly electrodes: readonly { readonly potential: number; readonly charge: number }[];
  /** Applied plus conductor charge in C. */
  readonly balance: number;
  /** Free equations including floating group charge residuals, 2-norm in C. */
  readonly residual: number;
  /** Iteration report with residual, right hand side norm and tolerance in C. */
  readonly linear?: SparseSolveReport;
}

function inCoulombs(r: SparseSolveReport, epsilon: number): SparseSolveReport {
  return {
    ...r,
    residual: r.residual * epsilon,
    rhsNorm: r.rhsNorm * epsilon,
    tolerance: r.tolerance * epsilon,
  };
}

function solve(s: System, options: SparseSolverOptions): ElectrostaticReport {
  const {
    operator,
    group,
    reference,
    free,
    drivenPotential,
    floatingCharge,
    vacuumPermittivity: epsilon,
  } = s;
  finite(drivenPotential);
  finite(floatingCharge);
  for (const [i, e] of s.electrodes.entries()) {
    if ((e.mode === 'driven' ? floatingCharge[i] : drivenPotential[i]) !== 0)
      throw new RangeError('Supply only the drive selected for each electrode');
  }
  // Work in potential differences from a driven electrode in each component.
  // This preserves constant fields exactly even with large common-mode shifts.
  const trial = Array.from(reference, (j, i) =>
    s.electrodes[i]?.mode === 'driven' ? drivenPotential[i]! - drivenPotential[j]! : 0
  );
  const applied = appliedElectrostaticCharge(s);
  const q = new Float64Array(reference.length);
  q.set(floatingCharge);
  for (const [i, g] of group.entries()) q[g]! += applied[i]!;
  const boundary =
    'matvec' in operator ? operator.matvec(trial) : operator.map((row) => dot(row, trial));
  const rhs = free.map((i) =>
    scalar('electric right hand side', q[i]! / epsilon - boundary[i]!, 'finite')
  );
  let linear: SparseSolveReport | undefined;
  let x: number[] = [];
  if (s.type === 'sparse-electrostatic') {
    const zero = new Float64Array(reference.length);
    const { absoluteTolerance = 0, relativeTolerance = 1e-10 } = options;
    try {
      const result = solveFree(
        { free, stiffness: s.operator, mass: zero, velocity: zero, displacement: zero },
        1,
        0,
        rhs,
        {
          ...options,
          relativeTolerance,
          absoluteTolerance:
            scalar('absoluteTolerance', absoluteTolerance, 'nonNegative') / epsilon,
        }
      );
      x = result.x;
      linear = inCoulombs(result.report, epsilon);
    } catch (error) {
      if (error instanceof SparseSolveError)
        throw new SparseSolveError(inCoulombs(error.report, epsilon));
      throw error;
    }
  } else if (free.length) {
    const A = free.map((i) => free.map((j) => s.operator[i]![j]!));
    x = choSolve(choFactor(A), rhs);
  }
  for (const [i, g] of free.entries()) trial[g] = x[i]!;
  const potential = finite(
    Float64Array.from(group, (g) =>
      s.electrodes[g]?.mode === 'driven'
        ? drivenPotential[g]!
        : trial[g]! + drivenPotential[reference[g]!]!
    )
  );
  const relativePotential = finite(Float64Array.from(group, (g) => trial[g]!));
  const result = { ...s, potential, relativePotential };
  // Recover individual reactions before reducing the tied vertex equations.
  const reaction = applied.map((v) => -v);
  let energy = 0;
  for (const [j, e] of s.elements.entries()) {
    const state = electrostaticResponse(result, j);
    energy += state.energy;
    for (const [a, i] of e.nodes.entries())
      reaction[i]! -= e.volume * dot(e.gradients[a]!, state.displacement);
  }
  finite(reaction);
  const residuals = new Float64Array(reference.length);
  for (const [i, g] of group.entries()) {
    residuals[g]! += reaction[i]!;
    if (g >= s.electrodes.length) reaction[i] = 0;
  }
  const electrodes = s.electrodes.map((e, i) => ({
    potential: potential[e.nodes[0]!]!,
    charge: residuals[i]!,
  }));
  for (const [i, v] of floatingCharge.entries()) residuals[i]! -= v;
  const residual = free.length
    ? scalar('charge residual', length(free.map((i) => residuals[i]!)), 'nonNegative')
    : 0;
  const appliedCharge = scalar(
    'applied charge',
    applied.reduce((r, v) => r + v, 0),
    'finite'
  );
  const balance = scalar(
    'charge balance',
    electrodes.reduce((total, e) => total + e.charge, appliedCharge),
    'finite'
  );
  scalar('electric energy', energy, 'nonNegative');
  s.potential.set(potential);
  s.relativePotential.set(relativePotential);
  s.reaction.set(reaction);
  return { energy, electrodes, appliedCharge, balance, residual, ...(linear && { linear }) };
}

/** Solve the constrained static Poisson equations by dense Cholesky. */
export function solveElectrostatic(s: Electrostatic): ElectrostaticReport {
  return solve(s, {});
}
/** Solve the sparse Poisson equations with charge tolerances in C. */
export function solveSparseElectrostatic(
  s: SparseElectrostatic,
  options: SparseSolverOptions = {}
): ElectrostaticReport {
  return solve(s, options);
}

/** Maxwell capacitance matrix in F for the driven electrodes, with all floating
 * electrode charges and external sources held fixed. Leaves the field unmodified. */
export function electrodeCapacitance(s: System, options: SparseSolverOptions = {}) {
  const electrodes = s.electrodes.flatMap((e, i) => (e.mode === 'driven' ? [i] : []));
  const matrix = electrodes.map(() => new Array<number>(electrodes.length));
  const trial = {
    ...s,
    potential: new Float64Array(s.potential.length),
    relativePotential: new Float64Array(s.potential.length),
    reaction: new Float64Array(s.reaction.length),
    drivenPotential: new Float64Array(s.drivenPotential.length),
    floatingCharge: new Float64Array(s.floatingCharge.length),
    nodeCharge: new Float64Array(s.nodeCharge.length),
    volumeChargeDensity: new Float64Array(s.volumeChargeDensity.length),
    surfaceChargeDensity: new Float64Array(s.surfaceChargeDensity.length),
  };
  for (const [j, id] of electrodes.entries()) {
    trial.drivenPotential[id] = 1;
    const response = solve(trial, options);
    for (const [i, a] of electrodes.entries()) matrix[i]![j] = response.electrodes[a]!.charge;
    trial.drivenPotential[id] = 0;
  }
  return { electrodes, matrix };
}
