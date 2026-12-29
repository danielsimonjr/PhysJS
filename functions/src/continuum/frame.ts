import { choFactor, choSolve, multiply, transpose } from '@danielsimonjr/mathts-functions';
import { cross, dot, length, sub, unit } from '../collision/vector';
import { readValue } from '../world/validate';
import { fields, finite, gravity, scalar, vector } from './common';
import { eigenmodes } from './modes';
import type { StructuralMode, StructureIntegrator } from './structure';

export interface FrameNode {
  readonly position: readonly number[];
  /** Restrain translations x, y, z followed by rotations about x, y, z. */
  readonly fixed?: readonly boolean[];
  /** World force (N) followed by moment (N m). */
  readonly load?: readonly number[];
  /** Optional point mass (kg) and principal moments about world axes (kg m²). */
  readonly mass?: number;
  readonly inertia?: readonly number[];
}

export interface BeamElement {
  /** Node indices from the start to the end of the member. */
  readonly nodes: readonly number[];
  /** A vector toward local +Y, projected onto the cross section. */
  readonly up: readonly number[];
  /** Young's modulus and shear modulus, in Pa. */
  readonly young: number;
  readonly shear: number;
  readonly density: number;
  readonly area: number;
  /** Area moments about local Y and Z, and torsion constant, in m⁴. */
  readonly iy: number;
  readonly iz: number;
  readonly torsion: number;
}

export interface FrameOptions {
  readonly nodes: readonly FrameNode[];
  readonly elements: readonly BeamElement[];
  readonly gravity?: readonly number[];
  /** Mass-proportional damping coefficient in 1/s. */
  readonly damping?: number;
}

type Matrix = readonly (readonly number[])[];
interface BeamData {
  readonly dofs: readonly number[];
  readonly transform: Matrix;
  readonly stiffness: Matrix;
  readonly weight: Float64Array;
  readonly length: number;
}

export interface Frame {
  readonly type: 'frame';
  readonly free: readonly number[];
  readonly elements: readonly BeamData[];
  readonly stiffness: Matrix;
  readonly mass: Matrix;
  /** Undeformed xyz positions, one triple per node. */
  readonly rest: Float64Array;
  /** Six components per node, translations followed by rotations. */
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly reaction: Float64Array;
  readonly load: Float64Array;
  readonly damping: number;
  time: number;
}

const zeros = (n: number): number[][] =>
  Array.from({ length: n }, () => new Array<number>(n).fill(0));
function product(matrix: Matrix, x: Float64Array): Float64Array {
  const values = Array.from(x);
  return Float64Array.from(matrix, (row) => dot(row, values));
}

/** Euler–Bernoulli beam. Linear axial/twist interpolation and cubic Hermite bending. */
function localMatrices(beam: BeamElement, l: number): { stiffness: number[][]; mass: number[][] } {
  const { area, density, young, shear, iy, iz, torsion } = beam;
  const stiffness = zeros(12),
    mass = zeros(12);
  const m = density * area * l;
  function block(matrix: number[][], indices: number[], factor: number, values: number[][]): void {
    for (const [a, i] of indices.entries())
      for (const [b, j] of indices.entries()) matrix[i]![j] = factor * values[a]![b]!;
  }
  function linear(indices: number[], rigidity: number, inertia: number): void {
    block(stiffness, indices, rigidity / l, [
      [1, -1],
      [-1, 1],
    ]);
    block(mass, indices, inertia / 6, [
      [2, 1],
      [1, 2],
    ]);
  }
  // Positive rotation about Y gives a negative Z slope.
  function bend(indices: number[], moment: number, signedLength: number): void {
    const p = signedLength,
      q = l * l;
    block(stiffness, indices, (young * moment) / l ** 3, [
      [12, 6 * p, -12, 6 * p],
      [6 * p, 4 * q, -6 * p, 2 * q],
      [-12, -6 * p, 12, -6 * p],
      [6 * p, 2 * q, -6 * p, 4 * q],
    ]);
    block(mass, indices, m / 420, [
      [156, 22 * p, 54, -13 * p],
      [22 * p, 4 * q, 13 * p, -3 * q],
      [54, 13 * p, 156, -22 * p],
      [-13 * p, -3 * q, -22 * p, 4 * q],
    ]);
  }
  linear([0, 6], young * area, m);
  linear([3, 9], shear * torsion, density * (iy + iz) * l);
  bend([1, 5, 7, 11], iz, l);
  bend([2, 4, 8, 10], iy, -l);
  return { stiffness, mass };
}

/** Assemble a three-dimensional, small-displacement frame with a consistent mass matrix. */
export function createFrame(options: FrameOptions): Frame {
  fields('frame', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > 256)
    throw new RangeError('Dense frame solver requires 2 to 256 nodes');
  if (!Array.isArray(elements) || !elements.length) throw new RangeError('Expected beam elements');
  const n = nodes.length * 6;
  const stiffness = zeros(n),
    mass = zeros(n);
  const rest = new Float64Array(nodes.length * 3),
    load = new Float64Array(n);
  const free: number[] = [];
  const points: number[][] = [];
  const g = options.gravity === undefined ? [0, 0, 0] : gravity(options.gravity);
  const acceleration = new Float64Array(n);
  for (const [a, node] of nodes.entries()) {
    fields('frame node', node, ['position', 'fixed', 'load', 'mass', 'inertia']);
    const position = vector('position', node.position);
    points.push(position);
    rest.set(position, 3 * a);
    acceleration.set(g, 6 * a);
    if (node.load !== undefined)
      load.set(readValue('load', node.load, { components: 6, rule: 'finite' }), 6 * a);
    const m = node.mass === undefined ? 0 : scalar('mass', node.mass, 'nonNegative');
    const inertia =
      node.inertia === undefined
        ? [0, 0, 0]
        : readValue('inertia', node.inertia, { components: 3, rule: 'nonNegative' });
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 6))
      throw new TypeError('Expected six fixed flags');
    for (let j = 0; j < 6; j++) {
      if (node.fixed !== undefined && typeof node.fixed[j] !== 'boolean')
        throw new TypeError('Expected six fixed flags');
      const i = 6 * a + j;
      if (!node.fixed?.[j]) free.push(i);
      mass[i]![i] = j < 3 ? m : inertia[j - 3]!;
    }
  }
  const assembled: BeamData[] = [];
  for (const beam of elements) {
    const properties = ['area', 'density', 'young', 'shear', 'iy', 'iz', 'torsion'] as const;
    fields('beam', beam, ['nodes', 'up', ...properties]);
    for (const key of properties) scalar(key, beam[key]);
    const ids = beam.nodes;
    if (!Array.isArray(ids) || ids.length !== 2 || ids[0] === ids[1])
      throw new RangeError('Expected two distinct beam nodes');
    for (const id of ids)
      if (!Number.isInteger(id) || id < 0 || id >= points.length)
        throw new RangeError('Invalid beam node');
    const edge = sub(points[ids[1]!]!, points[ids[0]!]!);
    const l = scalar('beam length', length(edge));
    const x = unit(edge)!;
    const up = unit(vector('up', beam.up));
    const z = up && unit(cross(x, up), 1e-12);
    if (!z) throw new RangeError('Beam up must be transverse to its axis');
    const basis = [x, cross(z, x), z];
    const transform = zeros(12);
    const dofs = Array.from({ length: 12 }, (_, i) => 6 * ids[Math.floor(i / 6)]! + (i % 6));
    for (let offset = 0; offset < 12; offset += 3) {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) transform[offset + i]![offset + j] = basis[i]![j]!;
    }
    const local = localMatrices(beam, l);
    const transposeT = transpose(transform);
    function assemble(matrix: number[][], global: number[][]): void {
      const rotated = multiply(multiply(transposeT, matrix), transform) as number[][];
      for (const [a, i] of dofs.entries()) {
        for (const [b, j] of dofs.entries()) global[i]![j]! += rotated[a]![b]!;
      }
    }
    assemble(local.stiffness, stiffness);
    assemble(local.mass, mass);
    const localG = product(
      transform,
      Float64Array.from(dofs, (i) => acceleration[i]!)
    );
    assembled.push({
      dofs,
      transform,
      stiffness: local.stiffness,
      length: l,
      weight: finite(product(local.mass, localG)),
    });
  }
  if (
    !stiffness.every((row) => row.every(Number.isFinite)) ||
    !mass.every((row) => row.every(Number.isFinite))
  )
    throw new RangeError('Non-finite frame matrix');
  const weight = product(mass, acceleration);
  for (let i = 0; i < n; i++) load[i]! += weight[i]!;
  return {
    type: 'frame',
    rest,
    stiffness,
    mass,
    free,
    load: finite(load),
    elements: assembled,
    time: 0,
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    displacement: new Float64Array(n),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
  };
}

function advance(frame: Frame, dt?: number, method?: StructureIntegrator): void {
  const { mass, stiffness, damping, free, load } = frame;
  const dynamic = dt !== undefined;
  const h = dt === undefined ? 0 : method === 'implicit-midpoint' ? dt / 2 : dt;
  // Solve for average/end velocity in dynamics or free displacement in statics.
  const u = frame.displacement.slice(),
    v = new Float64Array(u.length);
  if (dynamic) for (const i of free) v[i] = frame.velocity[i]!;
  else for (const i of free) u[i] = 0;
  const force = product(stiffness, u);
  const momentum = product(mass, v);
  const system = free.map((i) =>
    free.map((j) =>
      dynamic ? (1 + damping * h) * mass[i]![j]! + h * h * stiffness[i]![j]! : stiffness[i]![j]!
    )
  );
  const rhs = free.map((i) => {
    const residual = load[i]! - force[i]!;
    return dynamic ? momentum[i]! + h * residual : residual;
  });
  const x = free.length ? choSolve(choFactor(system), rhs) : [];
  const rate = new Float64Array(u.length);
  for (const [a, i] of free.entries()) {
    const solution = x[a]!;
    if (dynamic) {
      u[i]! += h * solution;
      rate[i] = (solution - v[i]!) / h + damping * solution;
      v[i] = method === 'implicit-midpoint' ? 2 * solution - v[i]! : solution;
    } else u[i] = solution;
  }
  // Consistent mass couples free motion to support reactions, including moments.
  const inertia = product(mass, rate);
  const reaction = product(stiffness, u).map((f, i) => f + inertia[i]! - load[i]!);
  for (const [a, i] of free.entries()) {
    if (method === 'implicit-midpoint') u[i]! += h * x[a]!;
    reaction[i] = 0;
  }
  finite(u);
  finite(v);
  finite(reaction);
  frame.displacement.set(u);
  frame.velocity.set(v);
  frame.reaction.set(reaction);
  if (dt !== undefined) frame.time += dt;
}

export function solveFrame(frame: Frame): void {
  advance(frame);
}

/** Reactions are sampled at the midpoint or end of the step, respectively. */
export function stepFrame(
  frame: Frame,
  dt: number,
  method: StructureIntegrator = 'implicit-midpoint'
): void {
  scalar('dt', dt);
  scalar('time', frame.time + dt);
  if (method !== 'implicit-midpoint' && method !== 'backward-euler')
    throw new RangeError('Unknown frame integrator');
  advance(frame, dt, method);
}

export function frameModes(frame: Frame): StructuralMode[] {
  const { free, mass, stiffness } = frame;
  return eigenmodes(free, stiffness, (i, j) => mass[i]![j]!);
}

export function frameEnergy(frame: Frame): { kinetic: number; elastic: number } {
  const { velocity: v, displacement: u } = frame;
  return {
    kinetic: dot(Array.from(v), Array.from(product(frame.mass, v))) / 2,
    elastic: dot(Array.from(u), Array.from(product(frame.stiffness, u))) / 2,
  };
}

/** Local elastic end forces and moments minus equivalent distributed self-weight loads. */
export function frameForces(frame: Frame): Float64Array[] {
  return frame.elements.map(({ transform, dofs, stiffness, weight }) => {
    const u = Float64Array.from(dofs, (i) => frame.displacement[i]!);
    return finite(product(stiffness, product(transform, u)).map((f, i) => f - weight[i]!));
  });
}
