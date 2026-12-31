import { choFactor, choSolve, type CsrMatrix } from '@danielsimonjr/mathts-functions';
import { dot, length } from '../collision/vector';
import { fields, finite, scalar, vector } from './common';
import {
  accumulateElementInternalFlux,
  assembleCapacity,
  assembleConductance,
  evaluateScalarElement,
  generalizedScalarMesh,
  type ScalarBoundaryData,
  type ScalarElementData,
} from './scalar-elements';
import { denseScalarMatrix, scalarTensor, type ScalarMatrix as Matrix } from './scalar-tetra';
import {
  solveFree,
  Triplets,
  type SparseSolverOptions,
  type SparseSolveReport,
} from './sparse-solver';

/** Temperature in K or °C. Use one scale consistently throughout the simulation; two-way thermoelastic coupling requires `absoluteTemperature` in K. */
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

/** Four- or ten-node tetrahedron with constant material properties in the reference configuration. */
export interface ThermalTetraElement {
  readonly type?: 'tetra';
  readonly order?: 1 | 2;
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

/** Eight- or twenty-node brick with constant material properties in the reference configuration. */
export interface ThermalHexaElement {
  readonly type: 'hexa';
  readonly order?: 1 | 2;
  readonly integration?: 'full' | 'reduced';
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

/** Two-node axial conducting bar. */
export interface ThermalTrussElement {
  readonly type: 'truss';
  readonly nodes: readonly number[];
  /** Cross-sectional area, m². */
  readonly area: number;
  /** Axial thermal conductivity, W/(m K). */
  readonly conductivity: number;
  /** kg/m³. */
  readonly density: number;
  /** J/(kg K). */
  readonly specificHeat: number;
  /** Volumetric heat input, W/m³. */
  readonly generation?: number;
}

/** Tetrahedral, hexahedral or axial bar thermal element. Omitting `type` selects a 4-node tetrahedron. */
export type ThermalElement = ThermalTetraElement | ThermalHexaElement | ThermalTrussElement;

/** One exterior face (3/6-node triangle, 4/8-node quad) or 1-node truss end cap. */
export interface ThermalBoundary {
  readonly nodes: readonly number[];
  /** Cross-sectional area in m² for 1-node truss end boundaries. */
  readonly area?: number;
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
  /** Defaults to `'lumped'` for linear-only meshes and `'consistent'` when any order-2 (`tet10`, `hex20`) element is present. Explicit `'lumped'` is rejected on order-2 meshes. */
  readonly capacityModel?: 'lumped' | 'consistent';
}

type ElementData = ScalarElementData;
type BoundaryData = ScalarBoundaryData;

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

function assemble<M extends Matrix | CsrMatrix>(
  options: ThermalOptions,
  matrix: (n: number) => { add(i: number, j: number, value: number): void; finish(): M }
) {
  fields('thermal', options, ['nodes', 'elements', 'boundaries', 'capacityModel']);
  const { nodes, elements, boundaries = [] } = options;
  if (
    !Array.isArray(nodes) ||
    !nodes.length ||
    !Array.isArray(elements) ||
    !elements.length ||
    !Array.isArray(boundaries)
  )
    throw new RangeError('Expected a thermal mesh with nodes and elements');
  let order2Kind: 'tet10' | 'hex20' | undefined;
  for (const element of elements) {
    const kind = element?.type ?? 'tetra';
    if (kind === 'tetra' && (element as ThermalTetraElement).order === 2) {
      order2Kind = 'tet10';
      break;
    }
    if (kind === 'hexa' && (element as ThermalHexaElement).order === 2) {
      order2Kind = 'hex20';
      break;
    }
  }
  const capacityModel = options.capacityModel ?? (order2Kind ? 'consistent' : 'lumped');
  if (capacityModel !== 'lumped' && capacityModel !== 'consistent')
    throw new RangeError('Unknown capacityModel');
  if (capacityModel === 'lumped' && order2Kind)
    throw new RangeError(
      `Order-2 ${order2Kind} thermal elements do not support capacityModel 'lumped'; use 'consistent'`
    );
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
  const mesh = generalizedScalarMesh(points);
  const assembled: ElementData[] = [];
  for (const [e, element] of elements.entries()) {
    const kind = element?.type ?? 'tetra';
    if (kind !== 'tetra' && kind !== 'hexa' && kind !== 'truss')
      throw new RangeError('Unknown thermal element type');
    fields('thermal element', element, [
      'type',
      'nodes',
      'conductivity',
      'density',
      'specificHeat',
      'generation',
      ...(kind === 'truss' ? ['area'] : kind === 'hexa' ? ['order', 'integration'] : ['order']),
    ]);
    const density = scalar('density', element.density);
    const specificHeat = scalar('specificHeat', element.specificHeat);
    const rhoCp = scalar('volumetric heat capacity', density * specificHeat);
    if (element.generation !== undefined)
      generation[e] = scalar('generation', element.generation, 'finite');

    if (kind === 'truss') {
      const te = element as ThermalTrussElement;
      const k = scalar('conductivity', te.conductivity);
      const cell = mesh.truss(te.nodes, te.area);
      const heat = scalar('element heat capacity', cell.volume * rhoCp);
      const shapeIntegrals = assembleCapacity(C, capacity, cell.nodes, heat, rhoCp, capacityModel);
      const data: ElementData = {
        type: 'truss',
        nodes: cell.nodes,
        volume: cell.volume,
        length: cell.length,
        area: cell.area,
        axis: cell.axis,
        conductivity: k,
        capacity: heat,
        shapeIntegrals,
      };
      assembleConductance(K, data);
      assembled.push(data);
    } else if (kind === 'hexa') {
      const he = element as ThermalHexaElement;
      const order = he.order ?? 1;
      if (order !== 1 && order !== 2) throw new RangeError('Expected thermal element order 1 or 2');
      if (
        he.integration !== undefined &&
        (order !== 2 || (he.integration !== 'full' && he.integration !== 'reduced'))
      )
        throw new RangeError('Expected full or reduced integration for twenty-node bricks');
      const D = scalarTensor('conductivity', he.conductivity);
      const cell = mesh.hexa(he.nodes, order, he.integration === 'reduced');
      const heat = scalar('element heat capacity', cell.volume * rhoCp);
      const shapeIntegrals = assembleCapacity(
        C,
        capacity,
        cell.nodes,
        heat,
        rhoCp,
        capacityModel,
        cell.lowerMass
      );
      const data: ElementData = {
        type: 'hexa',
        order,
        nodes: cell.nodes,
        volume: cell.volume,
        gradients: cell.gradients,
        conductivity: D,
        capacity: heat,
        shapeIntegrals,
        stations: cell.stations,
        hexa: cell.hexa,
      };
      assembleConductance(K, data);
      assembled.push(data);
    } else {
      const te = element as ThermalTetraElement;
      const order = te.order ?? 1;
      if (order !== 1 && order !== 2) throw new RangeError('Expected thermal element order 1 or 2');
      const D = scalarTensor('conductivity', te.conductivity);
      const cell = mesh.tetra(te.nodes, order);
      const heat = scalar('element heat capacity', cell.volume * rhoCp);
      const shapeIntegrals = assembleCapacity(
        C,
        capacity,
        cell.nodes,
        heat,
        rhoCp,
        capacityModel,
        cell.lowerMass
      );
      const data: ElementData = {
        type: 'tetra',
        order,
        nodes: cell.nodes,
        volume: cell.volume,
        gradients: cell.gradients,
        conductivity: D,
        capacity: heat,
        shapeIntegrals,
        ...(cell.stations && { stations: cell.stations }),
        ...(cell.quadratic && { quadratic: cell.quadratic }),
      };
      assembleConductance(K, data);
      assembled.push(data);
    }
  }
  const surfaces: BoundaryData[] = [];
  for (const [f, boundary] of boundaries.entries()) {
    fields('thermal boundary', boundary, ['nodes', 'area', 'flux', 'ambient', 'convection']);
    if (boundary.flux !== undefined) flux[f] = scalar('flux', boundary.flux, 'finite');
    if ((boundary.convection === undefined) !== (boundary.ambient === undefined))
      throw new RangeError('Supply convection and ambient together');
    const convection =
      boundary.convection === undefined ? 0 : scalar('convection', boundary.convection);
    const surface = mesh.boundary(boundary.nodes, convection, boundary.area);
    if (convection) {
      ambient[f] = scalar('ambient', boundary.ambient, 'finite');
      anchors.push(surface.nodes[0]!);
      const H = surface.convectionMatrix!;
      for (const [a, i] of surface.nodes.entries())
        for (const [b, j] of surface.nodes.entries()) K.add(i, j, H[a]![b]!);
    }
    surfaces.push(surface);
  }
  return {
    rest,
    elements: assembled,
    boundaries: surfaces,
    free,
    steadySupported: !mesh.references(anchors).includes(-1),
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
  return { type: 'thermal', ...assemble(options, denseScalarMatrix) };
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

/** Temperature, gradient and Fourier heat flux in the element at parametric coordinates (centroid by default). */
export function thermalResponse(
  s: System,
  index: number,
  coordinates?: number | readonly number[]
) {
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || !e) throw new RangeError('Expected thermal element index');
  return evaluateScalarElement(e, s.temperature, coordinates);
}

/** Nodal heat input (W) before storage and temperature constraints. */
export function thermalPower(s: System) {
  const applied = s.load.slice(),
    convection = new Float64Array(applied.length),
    internal = new Float64Array(applied.length);
  for (const [a, e] of s.elements.entries()) {
    const gen = s.generation[a]!;
    if (gen !== 0) {
      for (const [b, i] of e.nodes.entries()) applied[i]! += e.shapeIntegrals[b]! * gen;
    }
    accumulateElementInternalFlux(e, s.temperature, internal);
  }
  for (const [a, f] of s.boundaries.entries()) {
    const q = s.flux[a]!;
    if (q !== 0) {
      for (const [b, i] of f.nodes.entries()) applied[i]! += f.fluxWeights[b]! * q;
    }
    if (f.convectionMatrix) {
      const H = f.convectionMatrix;
      const amb = s.ambient[a]!;
      for (const [b, i] of f.nodes.entries()) {
        let sum = 0;
        for (const [c, j] of f.nodes.entries()) sum += H[b]![c]! * (amb - s.temperature[j]!);
        convection[i]! += sum;
      }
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
