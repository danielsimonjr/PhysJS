import { choFactor, choSolve, type CsrMatrix } from '@danielsimonjr/mathts-functions';
import { cross, dot, length, sub } from '../collision/vector';
import { fields, finite, scalar, vector } from './common';
import { linearTetra } from './linear-tetra';
import {
  solveFree,
  Triplets,
  type SparseSolverOptions,
  type SparseSolveReport,
} from './sparse-solver';

/** Temperature in K or °C. Use one scale consistently throughout the simulation. */
export interface ThermalNode {
  readonly position: readonly number[];
  readonly temperature: number;
  /** Hold this node at a specified temperature, initially temperature. */
  readonly fixed?: boolean;
  /** Concentrated input power in W. Negative values extract heat. */
  readonly load?: number;
  /** Extra lumped heat capacity in J/K. */
  readonly capacity?: number;
}

/** Four-node tetrahedron with constant properties in the reference configuration. */
export interface ThermalElement {
  readonly nodes: readonly number[];
  /** W/(m K). Scalar or symmetric positive definite 3×3 tensor in world axes. */
  readonly conductivity: number | readonly (readonly number[])[];
  /** kg/m³. */
  readonly density: number;
  /** J/(kg K). */
  readonly specificHeat: number;
  /** Volumetric heat input, W/m³. */
  readonly generation?: number;
}

/** One exterior triangle, with inward-positive heat flux and optional heat transfer to a fluid. */
export interface ThermalBoundary {
  readonly nodes: readonly number[];
  /** Prescribed heat flux in W/m², independent of convection. */
  readonly flux?: number;
  /** Heat transfer coefficient in W/(m² K). Requires ambient. */
  readonly convection?: number;
  readonly ambient?: number;
}

/** Initial and boundary data for linear heat conduction. */
export interface ThermalOptions {
  readonly nodes: readonly ThermalNode[];
  readonly elements: readonly ThermalElement[];
  readonly boundaries?: readonly ThermalBoundary[];
  /** Equal shares per element node by default. */
  readonly capacityModel?: 'lumped' | 'consistent';
}

type Matrix = readonly (readonly number[])[];
interface ElementData {
  readonly nodes: readonly number[];
  readonly volume: number;
  readonly gradients: Matrix;
  readonly conductivity: Matrix;
  readonly capacity: number;
}
interface BoundaryData {
  readonly nodes: readonly number[];
  readonly area: number;
  readonly convection: number;
}

/** Dense heat-conduction system. Geometry, matrices and topology stay fixed. */
export interface Thermal {
  readonly type: 'thermal';
  readonly rest: Float64Array;
  readonly elements: readonly ElementData[];
  readonly boundaries: readonly BoundaryData[];
  readonly free: readonly number[];
  /** False if any connected component lacks a fixed node or convective surface. */
  readonly steadySupported: boolean;
  /** Includes surface heat transfer. */
  readonly conductance: Matrix;
  readonly capacityMatrix: Matrix;
  /** Capacity row sums in J/K, including concentrated capacities. */
  readonly capacity: Float64Array;
  readonly temperature: Float64Array;
  /** Target temperatures on fixed nodes. Leave free entries at zero. */
  readonly prescribed: Float64Array;
  /** Mutable input powers, W per node. */
  readonly load: Float64Array;
  /** Mutable volumetric generation, W/m³ per element. */
  readonly generation: Float64Array;
  /** Mutable inward fluxes, W/m² per declared boundary. */
  readonly flux: Float64Array;
  /** Mutable ambient temperatures per declared boundary. */
  readonly ambient: Float64Array;
  /** Average temperature rates over the last step, K/s. */
  readonly rate: Float64Array;
  /** Heat input by temperature constraints in W, zero on free nodes. */
  readonly reaction: Float64Array;
  time: number;
}

/** CSR heat-conduction system. */
export interface SparseThermal extends Omit<Thermal, 'type' | 'conductance' | 'capacityMatrix'> {
  readonly type: 'sparse-thermal';
  readonly conductance: CsrMatrix;
  readonly capacityMatrix: CsrMatrix;
}

type System = Thermal | SparseThermal;

function tensor(value: ThermalElement['conductivity']) {
  if (typeof value === 'number') {
    const k = scalar('conductivity', value);
    return [
      [k, 0, 0],
      [0, k, 0],
      [0, 0, k],
    ];
  }
  if (!Array.isArray(value) || value.length !== 3)
    throw new RangeError('Expected a 3×3 conductivity tensor');
  const D = Array.from(value, (row) => vector('conductivity', row));
  for (let i = 1; i < 3; i++)
    for (let j = 0; j < i; j++) {
      if (D[i]![j] !== D[j]![i]) throw new RangeError('Conductivity must be symmetric');
    }
  choFactor(D);
  return D;
}

function indices(ids: readonly number[], count: number, n: number) {
  if (
    !Array.isArray(ids) ||
    ids.length !== count ||
    new Set(ids).size !== count ||
    Array.from(ids).some((i) => !Number.isSafeInteger(i) || i < 0 || i >= n)
  )
    throw new RangeError('Invalid thermal connectivity');
  return [...ids];
}

function denseMatrix(n: number) {
  if (n > 1536) throw new RangeError('Dense thermal solver supports up to 1536 nodes');
  const rows = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  return {
    add(i: number, j: number, v: number) {
      rows[i]![j]! += v;
    },
    finish() {
      if (rows.some((row) => !row.every(Number.isFinite)))
        throw new RangeError('Non-finite thermal matrix');
      return rows;
    },
  };
}

function assemble<M extends Matrix | CsrMatrix>(
  options: ThermalOptions,
  matrix: (n: number) => { add(i: number, j: number, value: number): void; finish(): M }
) {
  fields('thermal', options, ['nodes', 'elements', 'boundaries', 'capacityModel']);
  const { nodes, elements, boundaries = [], capacityModel = 'lumped' } = options;
  if (
    !Array.isArray(nodes) ||
    !nodes.length ||
    !Array.isArray(elements) ||
    !elements.length ||
    !Array.isArray(boundaries)
  )
    throw new RangeError('Expected a thermal mesh with nodes and elements');
  if (capacityModel !== 'lumped' && capacityModel !== 'consistent')
    throw new RangeError('Unknown capacityModel');
  const n = nodes.length;
  const rest = new Float64Array(n * 3),
    temperature = new Float64Array(n),
    prescribed = new Float64Array(n),
    load = new Float64Array(n),
    capacity = new Float64Array(n),
    generation = new Float64Array(elements.length),
    flux = new Float64Array(boundaries.length),
    ambient = new Float64Array(boundaries.length);
  const K = matrix(n),
    C = matrix(n),
    free: number[] = [],
    anchors: number[] = [];
  const points: number[][] = [];
  for (const [i, node] of nodes.entries()) {
    fields('thermal node', node, ['position', 'temperature', 'fixed', 'capacity', 'load']);
    const p = vector('position', node.position);
    points.push(p);
    rest.set(p, i * 3);
    temperature[i] = scalar('temperature', node.temperature, 'finite');
    if (node.fixed !== undefined && typeof node.fixed !== 'boolean')
      throw new TypeError('Expected a boolean fixed');
    if (node.fixed) {
      prescribed[i] = temperature[i]!;
      anchors.push(i);
    } else free.push(i);
    if (node.load !== undefined) load[i] = scalar('load', node.load, 'finite');
    if (node.capacity !== undefined) {
      capacity[i] = scalar('capacity', node.capacity, 'nonNegative');
      C.add(i, i, capacity[i]!);
    }
  }
  // Connected components track the constant-temperature nullspace in steady solves.
  const parent = new Int32Array(n).fill(-1);
  function root(i: number) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  }
  const faces = new Map<string, number>();
  const assembled: ElementData[] = [];
  for (const [e, element] of elements.entries()) {
    fields('thermal element', element, [
      'nodes',
      'conductivity',
      'density',
      'specificHeat',
      'generation',
    ]);
    const ids = indices(element.nodes, 4, n);
    const { volume, gradients } = linearTetra(ids.map((i) => points[i]!));
    const D = tensor(element.conductivity);
    const heat = scalar(
      'element heat capacity',
      volume * scalar('density', element.density) * scalar('specificHeat', element.specificHeat)
    );
    if (element.generation !== undefined)
      generation[e] = scalar('generation', element.generation, 'finite');
    for (const [a, i] of ids.entries()) {
      if (parent[i] === -1) parent[i] = i;
      parent[root(i)] = root(ids[0]!);
      // Opposite corners of neighboring tetrahedra must lie on opposite sides.
      const face = ids.filter((j) => i !== j).sort((x, y) => x - y);
      const [p, q, r] = face.map((j) => points[j]!) as [number[], number[], number[]];
      const side = Math.sign(dot(sub(points[i]!, p), cross(sub(q, p), sub(r, p))));
      const key = face.join(',');
      const other = faces.get(key);
      if (!side || other === 0 || other === side)
        throw new RangeError('Invalid tetrahedral face adjacency');
      faces.set(key, other === undefined ? side : 0);
      capacity[i]! += heat / 4;
      const d = D.map((row) => dot(row, gradients[a]!));
      for (const [b, j] of ids.entries()) {
        if (b >= a) {
          const k = volume * dot(d, gradients[b]!);
          K.add(i, j, k);
          if (i !== j) K.add(j, i, k);
        }
        if (capacityModel === 'consistent') C.add(i, j, (heat * (i === j ? 2 : 1)) / 20);
        else if (i === j) C.add(i, j, heat / 4);
      }
    }
    assembled.push({ nodes: ids, volume, gradients, conductivity: D, capacity: heat });
  }
  if (parent.includes(-1)) throw new RangeError('Unconnected thermal node');
  const surfaces: BoundaryData[] = [];
  for (const [f, boundary] of boundaries.entries()) {
    fields('thermal boundary', boundary, ['nodes', 'flux', 'ambient', 'convection']);
    const ids = indices(boundary.nodes, 3, n).sort((a, b) => a - b);
    const key = ids.join(',');
    if (!faces.get(key)) throw new RangeError('Expected a distinct exterior thermal boundary');
    faces.delete(key);
    const [p, q, r] = ids.map((i) => points[i]!) as [number[], number[], number[]];
    const area = scalar('boundary area', length(cross(sub(q, p), sub(r, p))) / 2);
    if (boundary.flux !== undefined) flux[f] = scalar('flux', boundary.flux, 'finite');
    if ((boundary.convection === undefined) !== (boundary.ambient === undefined))
      throw new RangeError('Supply convection and ambient together');
    const convection =
      boundary.convection === undefined ? 0 : scalar('convection', boundary.convection);
    if (convection) {
      ambient[f] = scalar('ambient', boundary.ambient, 'finite');
      anchors.push(ids[0]!);
      for (const i of ids)
        for (const j of ids) K.add(i, j, (convection * area * (i === j ? 2 : 1)) / 12);
    }
    surfaces.push({ nodes: ids, area, convection });
  }
  const grounded = new Set(anchors.map(root));
  return {
    rest,
    elements: assembled,
    boundaries: surfaces,
    free,
    steadySupported: parent.every((i) => grounded.has(root(i))),
    conductance: K.finish(),
    capacityMatrix: C.finish(),
    capacity: finite(capacity),
    temperature,
    prescribed,
    load,
    generation,
    flux,
    ambient,
    rate: new Float64Array(n),
    reaction: new Float64Array(n),
    time: 0,
  };
}

/** Assemble dense capacity and conductance matrices. */
export function createThermal(options: ThermalOptions): Thermal {
  return { type: 'thermal', ...assemble(options, denseMatrix) };
}
/** Assemble capacity and conductance directly into CSR matrices. */
export function createSparseThermal(options: ThermalOptions): SparseThermal {
  return { type: 'sparse-thermal', ...assemble(options, (n) => new Triplets(n)) };
}

/** Sensible heat in J relative to the given uniform datum, including point capacities. */
export function thermalEnergy(s: System, reference = 0): number {
  scalar('reference', reference, 'finite');
  return scalar(
    'thermal energy',
    s.capacity.reduce((sum, c, i) => sum + c * (s.temperature[i]! - reference), 0),
    'finite'
  );
}

/** Constant temperature gradient and Fourier heat flux in the element, in world axes. */
export function thermalResponse(s: System, index: number) {
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || !e) throw new RangeError('Expected thermal element index');
  const t0 = s.temperature[e.nodes[0]!]!;
  const gradient = [0, 1, 2].map((j) =>
    scalar(
      'temperature gradient',
      e.nodes.reduce((sum, i, a) => sum + e.gradients[a]![j]! * (s.temperature[i]! - t0), 0),
      'finite'
    )
  );
  const flux = e.conductivity.map((row) => scalar('heat flux', -dot(row, gradient), 'finite'));
  const temperature = scalar(
    'mean temperature',
    e.nodes.reduce((sum, i) => sum + s.temperature[i]! / 4, 0),
    'finite'
  );
  return { temperature, gradient, flux };
}

/** Nodal heat input (W) before storage and temperature constraints. */
export function thermalPower(s: System) {
  const applied = s.load.slice(),
    convection = new Float64Array(applied.length),
    internal = new Float64Array(applied.length);
  for (const [a, e] of s.elements.entries()) {
    // Work with temperature differences to preserve a uniform field exactly.
    const { flux } = thermalResponse(s, a);
    for (const [b, i] of e.nodes.entries()) {
      applied[i]! += (e.volume * s.generation[a]!) / 4;
      internal[i]! += e.volume * dot(e.gradients[b]!, flux);
    }
  }
  for (const [a, f] of s.boundaries.entries()) {
    const sum = f.nodes.reduce((r, i) => r + (s.ambient[a]! - s.temperature[i]!), 0);
    for (const i of f.nodes) {
      applied[i]! += (f.area * s.flux[a]!) / 3;
      convection[i]! += (f.convection * f.area * (sum + (s.ambient[a]! - s.temperature[i]!))) / 12;
    }
  }
  return { applied: finite(applied), convection: finite(convection), internal: finite(internal) };
}

/** First-order backward Euler or second-order Crank–Nicolson. */
export type ThermalIntegrator = 'backward-euler' | 'crank-nicolson';

/** Global heat balance. Positive power adds heat to the domain. */
export interface ThermalReport {
  /** Free nodal residual 2-norm in W. */
  readonly residual: number;
  /** Sum of nodal, volumetric and prescribed surface inputs in W. */
  readonly appliedPower: number;
  readonly convectionPower: number;
  readonly reactionPower: number;
  readonly storagePower: number;
  /** Storage rate minus applied, convective and reaction powers in W. */
  readonly balance: number;
  /** End sensible heat in J relative to zero on the chosen temperature scale. */
  readonly energy: number;
  readonly linear?: SparseSolveReport;
}

function product(matrix: Matrix | CsrMatrix, input: Float64Array) {
  const values = Array.from(input);
  return 'matvec' in matrix ? matrix.matvec(values) : matrix.map((row) => dot(row, values));
}

function solve(
  s: System,
  dt: number | undefined,
  method: ThermalIntegrator,
  options: SparseSolverOptions
): ThermalReport {
  if (method !== 'backward-euler' && method !== 'crank-nicolson')
    throw new RangeError('Unknown thermal integrator');
  if (dt === undefined && !s.steadySupported)
    throw new RangeError(
      'Steady heat conduction needs a fixed temperature or convection on every component'
    );
  const invDt = dt === undefined ? 0 : scalar('inverse time step', 1 / scalar('dt', dt));
  const time = scalar('time', s.time + (dt ?? 0), 'nonNegative');
  if (dt !== undefined && time <= s.time) throw new RangeError('Time cannot advance');
  const theta = method === 'crank-nicolson' ? 0.5 : 1;
  const { temperature, prescribed, capacityMatrix: C, conductance: K, free } = s;
  finite(temperature);
  finite(prescribed);
  for (const i of free)
    if (prescribed[i] !== 0) throw new RangeError('Cannot prescribe a free temperature');

  // Solve for an increment, including changes of fixed temperature in both
  // K and C. Distributed and nodal source values are held over this step.
  const initial = thermalPower(s);
  const increment = prescribed.map((v, i) => v - temperature[i]!);
  for (const i of free) increment[i] = 0;
  const dK = product(K, increment),
    dC = product(C, increment);
  const rhs = free.map((i) =>
    scalar(
      'thermal right hand side',
      initial.applied[i]! +
        initial.convection[i]! +
        initial.internal[i]! -
        theta * dK[i]! -
        invDt * dC[i]!,
      'finite'
    )
  );
  let x: number[] = [];
  let linear: SparseSolveReport | undefined;
  if (s.type === 'sparse-thermal') {
    const zero = new Float64Array(temperature.length);
    ({ x, report: linear } = solveFree(
      {
        free,
        stiffness: s.conductance,
        massMatrix: s.capacityMatrix,
        velocity: zero,
        displacement: zero,
      },
      theta,
      invDt,
      rhs,
      options
    ));
  } else if (free.length) {
    const A = free.map((i) =>
      free.map((j) => theta * s.conductance[i]![j]! + invDt * s.capacityMatrix[i]![j]!)
    );
    x = choSolve(choFactor(A), rhs);
  }
  const next = prescribed.slice();
  for (const [a, i] of free.entries()) {
    increment[i] = x[a]!;
    next[i] = temperature[i]! + x[a]!;
  }
  finite(next);
  const rate = finite(increment.map((v) => v * invDt));
  const weighted = theta === 1 ? next : temperature.map((v, i) => v + theta * increment[i]!);
  const { applied, convection, internal } = thermalPower({ ...s, temperature: weighted });
  const storage = product(C, rate);
  const reaction = finite(
    temperature.map((_, i) => storage[i]! - applied[i]! - internal[i]! - convection[i]!)
  );
  const residual = free.length
    ? scalar('thermal residual', length(free.map((i) => reaction[i]!)), 'nonNegative')
    : 0;
  for (const i of free) reaction[i] = 0;
  const sum = (v: Iterable<number>) => {
    let total = 0;
    for (const x of v) total += x;
    return scalar('power', total, 'finite');
  };
  const appliedPower = sum(applied),
    convectionPower = sum(convection),
    reactionPower = sum(reaction),
    storagePower = sum(storage);
  const balance = scalar(
    'heat balance',
    storagePower - appliedPower - convectionPower - reactionPower,
    'finite'
  );
  const energy = thermalEnergy({ ...s, temperature: next });
  s.temperature.set(next);
  s.rate.set(rate);
  s.reaction.set(reaction);
  s.time = time;
  return {
    appliedPower,
    convectionPower,
    reactionPower,
    storagePower,
    balance,
    energy,
    residual,
    ...(linear && { linear }),
  };
}

/** Solve steady heat conduction without changing time. Clears nodal rates. */
export function solveThermal(s: Thermal): ThermalReport {
  return solve(s, undefined, 'backward-euler', {});
}
/** Solve steady heat conduction by preconditioned conjugate gradients. */
export function solveSparseThermal(
  s: SparseThermal,
  options: SparseSolverOptions = {}
): ThermalReport {
  return solve(s, undefined, 'backward-euler', options);
}
/** Advance heat conduction by dt seconds. */
export function stepThermal(
  s: Thermal,
  dt: number,
  method: ThermalIntegrator = 'backward-euler'
): ThermalReport {
  return solve(s, dt, method, {});
}
/** Advance sparse heat conduction by dt seconds. Failed solves leave the state unchanged. */
export function stepSparseThermal(
  s: SparseThermal,
  dt: number,
  method: ThermalIntegrator = 'backward-euler',
  options: SparseSolverOptions = {}
): ThermalReport {
  return solve(s, dt, method, options);
}
