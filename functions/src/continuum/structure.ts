import { choFactor, choSolve, det, inv, eigh } from '@danielsimonjr/mathts-functions';
import { dot, length, neg, scale, sub, unit, add } from '../collision/vector';
import { fields, finite, gravity, scalar, vector } from './common';

export interface StructureNode {
  readonly position: readonly number[];
  /** Zero displacement on each selected Cartesian axis. */
  readonly fixed?: readonly boolean[];
  /** Additional lumped mass in kg. */
  readonly mass?: number;
  /** Persistent applied force in N. */
  readonly load?: readonly number[];
}

interface ElasticElement {
  readonly nodes: readonly number[];
  /** Young's modulus in Pa. */
  readonly young: number;
  /** kg/m³. */
  readonly density: number;
}

export interface TrussElement extends ElasticElement {
  readonly type: 'truss';
  readonly area: number;
}

export interface TetraElement extends ElasticElement {
  readonly type: 'tetra';
  readonly poisson: number;
}

export interface StructureOptions {
  readonly nodes: readonly StructureNode[];
  readonly elements: readonly (TrussElement | TetraElement)[];
  /** Body acceleration in m/s². Defaults to zero for load cases. */
  readonly gravity?: readonly number[];
  /** Mass-proportional damping coefficient in 1/s. */
  readonly damping?: number;
}

export interface Structure {
  readonly type: 'structure';
  readonly stiffness: readonly (readonly number[])[];
  readonly free: readonly number[];
  readonly elements: readonly StructuralElement[];
  /** One mass per node. The other buffers use xyz triples. */
  readonly mass: Float64Array;
  readonly rest: Float64Array;
  readonly load: Float64Array;
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly reaction: Float64Array;
  readonly damping: number;
  time: number;
}

interface ElasticData {
  readonly volume: number;
  readonly young: number;
}
interface TrussData extends ElasticData {
  readonly type: 'truss';
  readonly axis: readonly number[];
  readonly length: number;
  readonly area: number;
}
interface TetraData extends ElasticData {
  readonly type: 'tetra';
  readonly gradients: readonly (readonly number[])[];
  readonly mu: number;
  readonly lambda: number;
}
export type StructuralElement = (TrussData | TetraData) & { readonly nodes: readonly number[] };
type Block = (a: number, b: number, i: number, j: number) => number;

/** Each shape function has a constant spatial gradient within a linear tetrahedron. */
function tetra(
  points: number[][],
  young: number,
  poisson: number
): { data: TetraData; block: Block } {
  scalar('poisson', poisson, 'finite');
  if (poisson <= -1 || poisson >= 0.5) throw new RangeError('poisson must be in (-1, 0.5)');
  const edges = points.slice(1).map((p) => sub(p, points[0]!));
  const volume = Math.abs(det(edges) as number) / 6;
  if (!Number.isFinite(volume) || volume <= Number.EPSILON * Math.max(...edges.map(length)) ** 3)
    throw new RangeError('Degenerate tetrahedron');
  const inverse = inv(edges) as number[][];
  const gradients = [0, 1, 2].map((i) => inverse.map((row) => row[i]!));
  gradients.unshift(neg(gradients.reduce(add)));
  const mu = young / (2 * (1 + poisson));
  const lambda = (2 * mu * poisson) / (1 - 2 * poisson);
  // K_ai,bj = V grad(N_a)_k C_ikjl grad(N_b)_l
  const block: Block = (a, b, i, j) => {
    const x = gradients[a]!,
      y = gradients[b]!;
    return volume * (lambda * x[i]! * y[j]! + mu * (x[j]! * y[i]! + (i === j ? dot(x, y) : 0)));
  };
  return { data: { type: 'tetra', volume, young, gradients, lambda, mu }, block };
}

function truss(points: number[][], young: number, area: number): { data: TrussData; block: Block } {
  scalar('area', area);
  const edge = sub(points[1]!, points[0]!);
  const axis = unit(edge);
  if (!axis) throw new RangeError('Degenerate truss');
  const l = length(edge);
  const k = (young * area) / l;
  return {
    data: { type: 'truss', volume: area * l, young, length: l, area, axis },
    block: (a, b, i, j) => (a === b ? k : -k) * axis[i]! * axis[j]!,
  };
}

/** Assemble the small-strain stiffness matrix and lumped masses once. */
export function createStructure(options: StructureOptions): Structure {
  fields('structure', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || !nodes.length || nodes.length > 512)
    throw new RangeError('Dense structure solver requires 1 to 512 nodes');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected at least one element');
  const n = 3 * nodes.length;
  const rest = new Float64Array(n),
    load = new Float64Array(n),
    mass = new Float64Array(nodes.length);
  const free: number[] = [];
  const points: number[][] = [];
  for (const [a, node] of nodes.entries()) {
    fields('node', node, ['position', 'load', 'mass', 'fixed']);
    const p = vector('position', node.position);
    points.push(p);
    rest.set(p, 3 * a);
    if (node.load !== undefined) load.set(vector('load', node.load), 3 * a);
    if (node.mass !== undefined) mass[a] = scalar('mass', node.mass, 'nonNegative');
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 3))
      throw new TypeError('fixed must contain three booleans');
    for (let i = 0; i < 3; i++) {
      if (node.fixed !== undefined && typeof node.fixed[i] !== 'boolean')
        throw new TypeError('fixed must contain three booleans');
      if (!node.fixed?.[i]) free.push(3 * a + i);
    }
  }
  const stiffness = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const assembled: StructuralElement[] = [];
  for (const element of elements) {
    fields('element', element, [
      'type',
      'nodes',
      'density',
      'young',
      element?.type === 'truss' ? 'area' : 'poisson',
    ]);
    if (element.type !== 'truss' && element.type !== 'tetra')
      throw new RangeError('Unknown element type');
    const count = element.type === 'truss' ? 2 : 4;
    const ids = element.nodes;
    if (!Array.isArray(ids) || ids.length !== count || new Set(ids).size !== count)
      throw new RangeError('Invalid element connectivity');
    const local = Array.from(ids, (id: number) => {
      if (!Number.isInteger(id) || id < 0 || id >= points.length)
        throw new RangeError('Node index outside mesh');
      return points[id]!;
    });
    const young = scalar('young', element.young);
    const { data, block } =
      element.type === 'truss'
        ? truss(local, young, element.area)
        : tetra(local, young, element.poisson);
    assembled.push({ ...data, nodes: [...ids] });
    const share = (scalar('density', element.density) * data.volume) / count;
    for (let a = 0; a < count; a++) {
      const id = ids[a]!;
      mass[id] = mass[id]! + share;
      for (let b = 0; b < count; b++) {
        for (let i = 0; i < 3; i++) {
          const row = stiffness[3 * id + i]!;
          for (let j = 0; j < 3; j++) {
            const col = 3 * ids[b]! + j;
            row[col] = row[col]! + block(a, b, i, j);
          }
        }
      }
    }
  }
  if (!stiffness.every((row) => row.every(Number.isFinite)))
    throw new RangeError('Non-finite stiffness');
  const g = options.gravity === undefined ? [0, 0, 0] : gravity(options.gravity);
  for (let a = 0; a < nodes.length; a++) {
    scalar('nodal mass', mass[a]);
    const weight = scale(g, mass[a]!);
    for (let i = 0; i < 3; i++) load[3 * a + i] = load[3 * a + i]! + weight[i]!;
  }
  return {
    type: 'structure',
    stiffness,
    free,
    elements: assembled,
    rest,
    mass,
    load: finite(load),
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    time: 0,
    displacement: new Float64Array(n),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
  };
}

function internal(s: Structure, u: Float64Array): Float64Array {
  const values = Array.from(u);
  return Float64Array.from(s.stiffness, (row) => dot(row, values));
}

export type StructureIntegrator = 'backward-euler' | 'implicit-midpoint';

function solve(s: Structure, dt?: number, method?: StructureIntegrator): void {
  const { free, stiffness, load, mass, displacement, velocity, damping } = s;
  const u = new Float64Array(load.length),
    v = new Float64Array(load.length);
  const dynamic = dt !== undefined;
  // Backward Euler solves for end velocity, midpoint solves for average velocity.
  const midpoint = method === 'implicit-midpoint';
  const h = dt === undefined ? 1 : midpoint ? dt / 2 : dt;
  const spring = dynamic ? h * h : 1;
  const inertia = dynamic ? 1 + damping * h : 0;
  const restoring = dynamic ? internal(s, displacement) : undefined;
  const matrix = free.map((i) =>
    free.map((j) => spring * stiffness[i]![j]! + (i === j ? inertia * mass[Math.floor(i / 3)]! : 0))
  );
  const rhs = free.map((i) =>
    restoring ? velocity[i]! * mass[Math.floor(i / 3)]! + h * (load[i]! - restoring[i]!) : load[i]!
  );
  if (free.length) {
    const factor = choFactor(matrix);
    const x = choSolve(factor, rhs);
    for (const [k, i] of free.entries()) {
      v[i] = midpoint ? 2 * x[k]! - velocity[i]! : dynamic ? x[k]! : 0;
      u[i] = dt !== undefined ? displacement[i]! + dt * x[k]! : x[k]!;
    }
  }
  const reaction = internal(s, u).map((f, i) => f - load[i]!);
  for (const i of free) reaction[i] = 0;
  finite(u);
  finite(v);
  finite(reaction);
  s.displacement.set(u);
  s.velocity.set(v);
  s.reaction.set(reaction);
}

/** Solve K u = f on free axes. Reject mechanisms without a unique equilibrium. */
export function solveStatic(s: Structure): void {
  solve(s);
}

/** Advance M u'' + damping M u' + K u = load, assuming constant loading over dt. */
export function stepStructure(
  s: Structure,
  dt: number,
  method: StructureIntegrator = 'backward-euler'
): void {
  if (method !== 'backward-euler' && method !== 'implicit-midpoint')
    throw new RangeError('Unknown structure integrator');
  scalar('dt', dt);
  scalar('time', s.time + dt);
  solve(s, dt, method);
  s.time += dt;
}

/** Elastic and kinetic energy in joules. */
export function structureEnergy(s: Structure): { elastic: number; kinetic: number } {
  const elastic = dot(Array.from(s.displacement), Array.from(internal(s, s.displacement))) / 2;
  const kinetic = s.velocity.reduce(
    (sum, v, i) => sum + (s.mass[Math.floor(i / 3)]! * v * v) / 2,
    0
  );
  return { elastic, kinetic };
}

export type ElementStress =
  | { type: 'truss'; strain: number; stress: number; force: number }
  | { type: 'tetra'; stress: number[][]; strain: number[][]; vonMises: number };

/** Recover small strain and Cauchy stress (Pa) in element order. */
export function elementStress(s: Structure): ElementStress[] {
  return s.elements.map((element) => {
    const u = element.nodes.map((i) => Array.from(s.displacement.subarray(3 * i, 3 * i + 3)));
    if (element.type === 'truss') {
      const strain = dot(sub(u[1]!, u[0]!), element.axis) / element.length;
      const stress = element.young * strain;
      return { type: 'truss', strain, stress, force: stress * element.area };
    }
    const { gradients, lambda, mu } = element;
    const axes = [0, 1, 2];
    const strain = axes.map((i) =>
      axes.map((j) =>
        u.reduce((e, displacement, a) => {
          const g = gradients[a]!;
          return e + 0.5 * (displacement[i]! * g[j]! + displacement[j]! * g[i]!);
        }, 0)
      )
    );
    const trace = axes.reduce((e, i) => e + strain[i]![i]!, 0);
    const stress = strain.map((row, i) =>
      row.map((e, j) => 2 * mu * e + (i === j ? lambda * trace : 0))
    );
    const mean = ((2 * mu) / 3 + lambda) * trace;
    const dev = stress.flatMap((row, i) => row.map((v, j) => v - (i === j ? mean : 0)));
    return { type: 'tetra', strain, stress, vonMises: Math.sqrt(1.5 * dot(dev, dev)) };
  });
}

export interface StructuralMode {
  /** Natural frequency in Hz. */
  frequency: number;
  /** Mass-normalized displacement mode, including zeros at fixed axes. */
  shape: Float64Array;
}

/** Undamped free vibration, ordered by increasing frequency. */
export function structureModes(s: Structure): StructuralMode[] {
  const { free, stiffness, mass } = s;
  if (!free.length) return [];
  const k = free.map((i) => free.map((j) => stiffness[i]![j]!));
  const m = free.map((i) => free.map((j) => (i === j ? mass[Math.floor(i / 3)]! : 0)));
  const result = eigh(k, { b: m });
  const tolerance = Number.EPSILON * free.length * Math.abs(result.values.at(-1)!);
  return result.values.map((lambda, col) => {
    if (!Number.isFinite(lambda) || lambda < -tolerance)
      throw new RangeError('Invalid eigenvalue for a stable structure');
    const shape = new Float64Array(s.rest.length);
    for (const [row, i] of free.entries()) shape[i] = result.vectors[row]![col]!;
    return {
      frequency: Math.sqrt(lambda <= tolerance ? 0 : lambda) / (2 * Math.PI),
      shape: finite(shape),
    };
  });
}
