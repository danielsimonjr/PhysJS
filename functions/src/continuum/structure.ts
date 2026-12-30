import {
  condenseEnhancement,
  prepareEnhancement,
  enhancementAt,
  type HexaStrainRule,
  type HexaStrainResult,
  type HexaEnhancement,
} from './hexa-enhancement';
export type { HexaStrainRule, HexaStrainResult } from './hexa-enhancement';
import { type CsrMatrix, choFactor, choSolve } from '@danielsimonjr/mathts-functions';
import {
  hexahedron,
  hexaMass,
  natural,
  hexaGradients,
  hexaEdges,
  type HexaGeometry,
} from './hexahedron';
export {
  hexaVolume,
  hexaPoint,
  hexaCurvature,
  hexaFaceForces,
  type HexaGeometry,
} from './hexahedron';
import { linearTetra } from './linear-tetra';
import { eigenmodes } from './modes';
import { dot, length, sub, unit } from '../collision/vector';
import { fields, finite, gravity, scalar, vector } from './common';
import {
  barycentric,
  edges as tetraEdges,
  quadraticTetra,
  quadraticMass,
  tetraGradients,
  type TetraGeometry,
} from './quadratic-tetra';
export { tetraPoint, tetraVolume, tetraFaceForces, type TetraGeometry } from './quadratic-tetra';

import {
  Triplets,
  solveFree,
  type SparseSolverOptions,
  type SparseSolveReport,
} from './sparse-solver';
export {
  SparseSolveError,
  type SparseSolverOptions,
  type SparseSolveReport,
} from './sparse-solver';

/** Node in the structural mesh. */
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

/** Axial member between two nodes. */
export interface TrussElement extends ElasticElement {
  readonly type: 'truss';
  readonly area: number;
}

/** Four-node linear tetrahedron. */
export interface TetraElement extends ElasticElement {
  readonly type: 'tetra';
  readonly order?: 1;
  readonly poisson: number;
}

/** Ten-node isoparametric tetrahedron. Use A, B, C, D, AB, BC, CA, AD, BD, CD. */
export interface QuadraticTetraElement extends ElasticElement {
  readonly type: 'tetra';
  readonly order: 2;
  readonly poisson: number;
}

/** Optional constraints and generalized loads on a brick's three local
 * second derivatives, in rr, ss, tt order with world xyz components. */
export interface HexaCurvature {
  /** Constrain selected curvature components to zero. Defaults to nine free axes. */
  readonly fixed?: readonly boolean[];
  /** Nine generalized loads in N m², conjugate to the curvatures in 1/m. */
  readonly load?: readonly number[];
}

/** Eight-node trilinear brick. Use the four corners of the lower face
 * counterclockwise as seen from the upper face, then their upper partners. */
export interface HexaElement extends ElasticElement {
  readonly type: 'hexa';
  readonly poisson: number;
  /** Eight trilinear corners (default), or order 2 with an additional
   * twelve edge nodes AB, BC, CD, DA, EF, FG, GH, HE, AE, BF, CG, DH. */
  readonly order?: 1 | 2;
  /** Twenty-node stiffness integration. Full uses 27 points. Reduced uses
   * eight and may have additional zero-energy modes on underconstrained meshes. */
  readonly integration?: 'full' | 'reduced';
  /** Add nine local curvature freedoms on an affine brick. Uses consistent mass. */
  readonly curvature?: boolean | HexaCurvature;
  /** Condense nine local enhanced strain parameters for linear elasticity or StVK.
   * Choose eas9 for patch consistency, chrono-10 for the native local frame. */
  readonly enhancedStrain?: HexaStrainRule;
}

/** Geometry, materials and loads for the structure. */
export interface StructureOptions {
  readonly nodes: readonly StructureNode[];
  readonly elements: readonly (TrussElement | TetraElement | QuadraticTetraElement | HexaElement)[];
  /** Chrono 10 uses a distinct stiffness geometry and corner volume on ten-node tetrahedra.
   * It uses the quadrature volume for lumped inertia on reduced twenty-node hexahedra. */
  readonly quadraticConvention?: 'isoparametric' | 'chrono-10';
  /** Consistent inertia is required with curvature and selected automatically in that case. Other meshes default to lumped inertia. */
  readonly massModel?: 'lumped' | 'consistent';
  /** Body acceleration in m/s². Defaults to zero for load cases. */
  readonly gravity?: readonly number[];
  /** Mass-proportional damping coefficient in 1/s. */
  readonly damping?: number;
}

/** Dense structural system and its state. */
export interface Structure {
  readonly type: 'structure';
  readonly stiffness: readonly (readonly number[])[];
  readonly free: readonly number[];
  readonly elements: readonly StructuralElement[];
  /** Equal-share mass per vertex including point masses. The three extra slots per curvature brick have zero translational mass. */
  readonly mass: Float64Array;
  /** Full generalized inertia when massModel is consistent, including constrained rows and curvature coupling. */
  readonly massMatrix?: CsrMatrix;
  readonly rest: Float64Array;
  readonly load: Float64Array;
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly reaction: Float64Array;
  readonly damping: number;
  time: number;
}

/** Sparse structural system and its state. */
export interface SparseStructure extends Omit<Structure, 'type' | 'stiffness'> {
  readonly type: 'sparse-structure';
  readonly stiffness: CsrMatrix;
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
interface ContinuumData extends ElasticData {
  /** Shape gradients at the parametric center. */
  readonly gradients: readonly (readonly number[])[];
  readonly mu: number;
  readonly lambda: number;
}
interface TetraData extends ContinuumData {
  readonly type: 'tetra';
  readonly quadratic?: TetraGeometry;
  readonly hexa?: never;
}
interface HexaData extends ContinuumData {
  readonly type: 'hexa';
  readonly hexa: HexaGeometry;
  /** Offset in the displacement, velocity, load and reaction buffers of nine internal coordinates. */
  readonly curvatureOffset?: number;
  readonly enhancement?: HexaEnhancement;
  readonly quadratic?: never;
}
/** Element types accepted by the structural model. */
export type StructuralElement = (TrussData | TetraData | HexaData) & {
  readonly nodes: readonly number[];
};
type Block = (a: number, b: number, i: number, j: number) => number;

/** Interpolate the small-strain displacement field. */
function continuum(
  points: number[][],
  young: number,
  poisson: number,
  convention: NonNullable<StructureOptions['quadraticConvention']>,
  curvature: boolean,
  enhancedStrain?: HexaStrainRule,
  reduced = false
): { data: TetraData | HexaData; block: Block } {
  scalar('poisson', poisson, 'finite');
  if (poisson <= -1 || poisson >= 0.5) throw new RangeError('poisson must be in (-1, 0.5)');
  const mu = young / (2 * (1 + poisson));
  const lambda = (2 * mu * poisson) / (1 - 2 * poisson);
  if (points.length !== 4) {
    const data: TetraData | HexaData =
      points.length === 8 || points.length === 20
        ? { type: 'hexa', young, lambda, mu, ...hexahedron(points, curvature, reduced) }
        : { type: 'tetra', young, lambda, mu, ...quadraticTetra(points, convention) };
    const { integration } = (data.hexa ?? data.quadratic)!;
    const enhancement =
      data.hexa && enhancedStrain
        ? prepareEnhancement(data.hexa, enhancedStrain, lambda, mu)
        : undefined;
    const condensed = enhancement && condenseEnhancement(enhancement);
    const block: Block = (a, b, i, j) => {
      let k = 0;
      for (const { gradients, volume } of integration) {
        const x = gradients[a]!,
          y = gradients[b]!;
        k += volume * (lambda * x[i]! * y[j]! + mu * (x[j]! * y[i]! + (i === j ? dot(x, y) : 0)));
      }
      return condensed ? k - condensed.correction(3 * a + i, 3 * b + j) : k;
    };
    return { data: enhancement && data.hexa ? { ...data, enhancement } : data, block };
  }
  const { gradients, volume } = linearTetra(points);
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

function assemble(options: StructureOptions, sparse: false): Structure;
function assemble(options: StructureOptions, sparse: true): SparseStructure;
function assemble(options: StructureOptions, sparse: boolean): Structure | SparseStructure {
  fields('structure', options, [
    'nodes',
    'elements',
    'gravity',
    'damping',
    'quadraticConvention',
    'massModel',
  ]);
  const { quadraticConvention = 'isoparametric', massModel = 'lumped' } = options;
  if (massModel !== 'lumped' && massModel !== 'consistent')
    throw new RangeError('Expected lumped or consistent massModel');
  if (quadraticConvention !== 'isoparametric' && quadraticConvention !== 'chrono-10')
    throw new RangeError('Unknown quadraticConvention');
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || !nodes.length) throw new RangeError('Expected at least one node');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected at least one element');
  // Preserve all physical vertex indices. Append three independent vector slots
  // per curvature element, with no fictitious point mass or rigid translation.
  const enhancedCount = elements.filter((e) => e?.type === 'hexa' && e.curvature).length;
  if (enhancedCount && options.massModel === 'lumped')
    throw new RangeError('Hexahedral curvature requires consistent mass');
  const slots = nodes.length + 3 * enhancedCount;
  if (!sparse && slots > 512)
    throw new RangeError(
      'Dense structure solver requires 1 to 512 nodes including internal vector slots'
    );
  const n = 3 * slots;
  let next = nodes.length;
  const entries = sparse ? new Triplets(n) : undefined;
  const inertia = massModel === 'consistent' || enhancedCount ? new Triplets(n) : undefined;
  const rest = new Float64Array(n),
    load = new Float64Array(n),
    mass = new Float64Array(slots);
  const free: number[] = [];
  const points: number[][] = [];
  for (const [a, node] of nodes.entries()) {
    fields('node', node, ['position', 'load', 'mass', 'fixed']);
    const p = vector('position', node.position);
    points.push(p);
    rest.set(p, 3 * a);
    if (node.load !== undefined) load.set(vector('load', node.load), 3 * a);
    if (node.mass !== undefined) mass[a] = scalar('mass', node.mass, 'nonNegative');
    if (inertia && mass[a]) for (let i = 3 * a; i < 3 * a + 3; i++) inertia.add(i, i, mass[a]!);
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 3))
      throw new TypeError('fixed must contain three booleans');
    for (let i = 0; i < 3; i++) {
      if (node.fixed !== undefined && typeof node.fixed[i] !== 'boolean')
        throw new TypeError('fixed must contain three booleans');
      if (!node.fixed?.[i]) free.push(3 * a + i);
    }
  }
  const stiffness = sparse
    ? undefined
    : Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const assembled: StructuralElement[] = [];
  for (const element of elements) {
    fields('element', element, [
      'type',
      'nodes',
      'density',
      'young',
      ...(element?.type === 'truss'
        ? ['area']
        : element?.type === 'hexa'
          ? ['poisson', 'curvature', 'enhancedStrain', 'order', 'integration']
          : ['poisson', 'order']),
    ]);
    if (element.type !== 'truss' && element.type !== 'tetra' && element.type !== 'hexa')
      throw new RangeError('Unknown element type');
    const order = element.type !== 'truss' && element.order !== undefined ? element.order : 1;
    if (order !== 1 && order !== 2) throw new RangeError('Expected volume element order 1 or 2');
    const count =
      element.type === 'truss'
        ? 2
        : element.type === 'hexa'
          ? order === 2
            ? 20
            : 8
          : order === 1
            ? 4
            : 10;
    const ids = element.nodes;
    if (!Array.isArray(ids) || ids.length !== count || new Set(ids).size !== count)
      throw new RangeError('Invalid element connectivity');
    const local = Array.from(ids, (id: number) => {
      if (!Number.isInteger(id) || id < 0 || id >= points.length)
        throw new RangeError('Node index outside mesh');
      return points[id]!;
    });
    const rule = element.type === 'hexa' ? element.integration : undefined;
    if (rule !== undefined && (order !== 2 || (rule !== 'full' && rule !== 'reduced')))
      throw new RangeError('Expected full or reduced integration for twenty-node bricks');
    const curvature = element.type === 'hexa' ? element.curvature : undefined;
    if (curvature !== undefined && typeof curvature !== 'boolean')
      fields('hexa curvature', curvature, ['load', 'fixed']);
    const enhancedStrain = element.type === 'hexa' ? element.enhancedStrain : undefined;
    if (enhancedStrain !== undefined && enhancedStrain !== 'eas9' && enhancedStrain !== 'chrono-10')
      throw new RangeError('Unknown enhancedStrain convention');
    if (order === 2 && (curvature || enhancedStrain))
      throw new RangeError('Curvature and enhanced strain are only available on eight-node bricks');
    if (curvature && enhancedStrain)
      throw new RangeError('Curvature and enhancedStrain cannot be combined');
    const connectivity: number[] = [...ids];
    if (curvature) {
      const { fixed, load: generalized } = curvature === true ? {} : curvature;
      if (fixed !== undefined && (!Array.isArray(fixed) || fixed.length !== 9))
        throw new RangeError('Expected nine curvature constraints');
      if (generalized !== undefined && (!Array.isArray(generalized) || generalized.length !== 9))
        throw new RangeError('Expected nine curvature loads');
      for (let i = 0; i < 9; i++) {
        if (fixed !== undefined && typeof fixed[i] !== 'boolean')
          throw new TypeError('Expected boolean curvature constraints');
        if (!fixed?.[i]) free.push(3 * next + i);
        if (generalized !== undefined)
          load[3 * next + i] = scalar('curvature load', generalized[i], 'finite');
      }
      connectivity.push(next, next + 1, next + 2);
      next += 3;
    }
    const young = scalar('young', element.young);
    const { data, block } =
      element.type === 'truss'
        ? truss(local, young, element.area)
        : continuum(
            local,
            young,
            element.poisson,
            quadraticConvention,
            !!curvature,
            enhancedStrain,
            rule === 'reduced'
          );
    const geometry = data.type === 'tetra' ? data.quadratic : undefined;
    // A consistent matrix always uses the supplied physical reference map.
    const nativeVolume =
      data.type === 'hexa' && quadraticConvention === 'chrono-10'
        ? data.hexa.reducedVolume
        : geometry?.massVolume;
    const massVolume = inertia ? data.volume : (nativeVolume ?? data.volume);
    const density = scalar('density', element.density);
    const share = (density * massVolume) / count;
    const exact = !inertia
      ? undefined
      : data.type === 'hexa'
        ? hexaMass(data.hexa, enhancedStrain === 'chrono-10')
        : geometry
          ? quadraticMass(geometry)
          : undefined;
    const effective =
      inertia && data.type === 'tetra' && geometry
        ? { ...data, quadratic: { ...geometry, massVolume } }
        : data;
    assembled.push({
      ...effective,
      nodes: connectivity,
      ...(curvature && { curvatureOffset: 3 * connectivity[8]! }),
    });
    for (let a = 0; a < connectivity.length; a++) {
      const id = connectivity[a]!;
      if (a < count) mass[id] = mass[id]! + share;
      for (let b = 0; b < connectivity.length; b++) {
        if (inertia) {
          // Exact linear simplex moments: ∫ N_a N_b = V(1 + δ_ab)/(n(n+1)).
          const value = exact
            ? density * exact[Math.max(a, b)]![Math.min(a, b)]!
            : (share * (a === b ? 2 : 1)) / (count + 1);
          for (let i = 0; i < 3; i++) inertia.add(3 * id + i, 3 * connectivity[b]! + i, value);
        }
        for (let i = 0; i < 3; i++) {
          const row = 3 * id + i;
          for (let j = 0; j < 3; j++) {
            const col = 3 * connectivity[b]! + j;
            const value = block(a, b, i, j);
            if (entries) entries.add(row, col, value);
            else stiffness![row]![col]! += value;
          }
        }
      }
    }
  }
  if (assembled.some((e) => e.type !== 'truss' && (e.quadratic || e.hexa?.order === 2))) {
    // Two neighboring cells must use the same interpolation on a shared edge.
    const midpoints = new Map<string, number>();
    for (const e of assembled)
      if (e.type !== 'truss') {
        const edges = e.type === 'hexa' ? hexaEdges : tetraEdges;
        for (const [k, [a, b]] of edges.entries()) {
          const i = e.nodes[a]!,
            j = e.nodes[b]!;
          const key = Math.min(i, j) + ',' + Math.max(i, j);
          const mid = e.quadratic ? e.nodes[4 + k]! : e.hexa?.order === 2 ? e.nodes[8 + k]! : -1;
          if (midpoints.has(key) && midpoints.get(key) !== mid)
            throw new RangeError('Incompatible midside nodes on shared volume element edge');
          midpoints.set(key, mid);
        }
      }
  }
  if (stiffness && !stiffness.every((row) => row.every(Number.isFinite)))
    throw new RangeError('Non-finite stiffness');
  const g = options.gravity === undefined ? [0, 0, 0] : gravity(options.gravity);
  const massMatrix = inertia?.finish();
  const body =
    massMatrix && options.gravity !== undefined
      ? massMatrix.matvec(
          Array.from({ length: n }, (_, i) => (i < 3 * nodes.length ? g[i % 3]! : 0))
        )
      : undefined;
  for (let a = 0; a < slots; a++) {
    if (a < nodes.length) scalar('nodal mass', mass[a]);
    if (massMatrix) scalar('consistent mass diagonal', massMatrix.get(3 * a, 3 * a));
    for (let i = 0; i < 3; i++) load[3 * a + i]! += body ? body[3 * a + i]! : g[i]! * mass[a]!;
  }
  const state = {
    ...(massMatrix && { massMatrix }),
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
  return entries
    ? { ...state, type: 'sparse-structure', stiffness: entries.finish() }
    : { ...state, type: 'structure', stiffness: stiffness! };
}

/** Assemble the small-strain dense stiffness matrix and inertia once. */
export function createStructure(options: StructureOptions): Structure {
  return assemble(options, false);
}

/** Assemble trusses, tetrahedra and bricks directly into a compressed sparse row matrix. */
export function createSparseStructure(options: StructureOptions): SparseStructure {
  return assemble(options, true);
}

function internal(s: Structure | SparseStructure, u: Float64Array): Float64Array {
  const values = Array.from(u);
  if (s.type === 'sparse-structure') return Float64Array.from(s.stiffness.matvec(values));
  return Float64Array.from(s.stiffness, (row) => dot(row, values));
}

/** Time integration scheme for structural dynamics. */
export type StructureIntegrator = 'backward-euler' | 'implicit-midpoint';

function solve(
  s: Structure | SparseStructure,
  dt?: number,
  method?: StructureIntegrator,
  options: SparseSolverOptions = {}
): SparseSolveReport | undefined {
  const { free, load, mass, displacement, velocity, damping } = s;
  const u = new Float64Array(load.length),
    v = new Float64Array(load.length);
  const dynamic = dt !== undefined;
  // Backward Euler solves for end velocity, midpoint solves for average velocity.
  const midpoint = method === 'implicit-midpoint';
  const h = dt === undefined ? 1 : midpoint ? dt / 2 : dt;
  const spring = dynamic ? h * h : 1;
  const inertia = dynamic ? 1 + damping * h : 0;
  const restoring = dynamic ? internal(s, displacement) : undefined;
  const matrixMass = dynamic ? s.massMatrix : undefined;
  const momentum = matrixMass?.matvec(Array.from(velocity));
  const rhs = free.map((i) =>
    restoring
      ? (momentum ? momentum[i]! : velocity[i]! * mass[Math.floor(i / 3)]!) +
        h * (load[i]! - restoring[i]!)
      : load[i]!
  );
  let x: number[] = [];
  let report: SparseSolveReport | undefined;
  if (s.type === 'sparse-structure') {
    ({ x, report } = solveFree(s, spring, inertia, rhs, options));
  } else if (free.length) {
    const { stiffness } = s;
    const matrix = free.map((i) =>
      free.map(
        (j) =>
          spring * stiffness[i]![j]! +
          inertia * (matrixMass ? matrixMass.get(i, j) : i === j ? mass[Math.floor(i / 3)]! : 0)
      )
    );
    x = choSolve(choFactor(matrix), rhs);
  }
  for (const [k, i] of free.entries()) {
    v[i] = midpoint ? 2 * x[k]! - velocity[i]! : dynamic ? x[k]! : 0;
    u[i] = dt !== undefined ? displacement[i]! + dt * x[k]! : x[k]!;
  }
  const reaction = internal(s, u).map((f, i) => f - load[i]!);
  if (matrixMass && dt !== undefined) {
    // Support reactions include acceleration of the coupled free coordinates.
    const force = matrixMass.matvec(
      Array.from(
        v,
        (x, i) => (x - velocity[i]!) / dt + damping * (midpoint ? (x + velocity[i]!) / 2 : x)
      )
    );
    for (let i = 0; i < reaction.length; i++) {
      if (midpoint) reaction[i] = (reaction[i]! + restoring![i]! - load[i]!) / 2;
      reaction[i]! += force[i]!;
    }
  }
  for (const i of free) reaction[i] = 0;
  finite(u);
  finite(v);
  finite(reaction);
  s.displacement.set(u);
  s.velocity.set(v);
  s.reaction.set(reaction);
  return report;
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

/** Solve sparse static equilibrium and clear velocities after convergence. */
export function solveSparseStatic(
  s: SparseStructure,
  options: SparseSolverOptions = {}
): SparseSolveReport {
  return solve(s, undefined, undefined, options)!;
}

/** Implicit dynamics on the reduced sparse system. A rejected solve leaves time and state intact. */
export function stepSparseStructure(
  s: SparseStructure,
  dt: number,
  method: StructureIntegrator = 'backward-euler',
  options: SparseSolverOptions = {}
): SparseSolveReport {
  if (method !== 'backward-euler' && method !== 'implicit-midpoint')
    throw new RangeError('Unknown structure integrator');
  scalar('dt', dt);
  scalar('time', s.time + dt);
  const result = solve(s, dt, method, options)!;
  s.time += dt;
  return result;
}

/** Elastic and kinetic energy in joules. */
export function structureEnergy(s: Structure | SparseStructure): {
  elastic: number;
  kinetic: number;
} {
  const elastic = dot(Array.from(s.displacement), Array.from(internal(s, s.displacement))) / 2;
  const momentum = s.massMatrix?.matvec(Array.from(s.velocity));
  const kinetic = s.velocity.reduce(
    (sum, v, i) => sum + (momentum ? momentum[i]! * v : s.mass[Math.floor(i / 3)]! * v * v) / 2,
    0
  );
  return { elastic, kinetic };
}

/** Stress result for a structural element. */
export type ElementStress =
  | { type: 'truss'; strain: number; stress: number; force: number }
  | (({ type: 'tetra' } | { type: 'hexa' }) & {
      stress: number[][];
      strain: number[][];
      vonMises: number;
      enhancement?: HexaStrainResult;
    });

/** Recover small strain and Cauchy stress (Pa) in element order at each parametric center. */
export function elementStress(s: Structure | SparseStructure): ElementStress[] {
  return s.elements.map((element) => {
    const u = element.nodes.map((i) => Array.from(s.displacement.subarray(3 * i, 3 * i + 3)));
    if (element.type === 'truss') {
      const strain = dot(sub(u[1]!, u[0]!), element.axis) / element.length;
      const stress = element.young * strain;
      return { type: 'truss', strain, stress, force: stress * element.area };
    }
    const enhanced =
      element.hexa && element.enhancement
        ? enhancementAt(
            element.hexa,
            element.enhancement,
            [0, 0, 0],
            condenseEnhancement(element.enhancement, u, false, false).parameters
          )
        : undefined;
    return continuumStress(element, u, element.gradients, enhanced);
  });
}

function continuumStress<T extends 'tetra' | 'hexa'>(
  element: ContinuumData & { type: T },
  u: number[][],
  gradients: ContinuumData['gradients'],
  enhancement?: HexaStrainResult
) {
  const { lambda, mu } = element;
  const axes = [0, 1, 2];
  const strain = axes.map((i) =>
    axes.map((j) =>
      u.reduce((e, displacement, a) => {
        const g = gradients[a]!;
        return e + 0.5 * (displacement[i]! * g[j]! + displacement[j]! * g[i]!);
      }, enhancement?.addition[i]![j] ?? 0)
    )
  );
  const trace = axes.reduce((e, i) => e + strain[i]![i]!, 0);
  const stress = strain.map((row, i) =>
    row.map((e, j) => 2 * mu * e + (i === j ? lambda * trace : 0))
  );
  const mean = ((2 * mu) / 3 + lambda) * trace;
  const dev = stress.flatMap((row, i) => row.map((v, j) => v - (i === j ? mean : 0)));
  return {
    type: element.type,
    strain,
    stress,
    ...(enhancement && { enhancement }),
    vonMises: Math.sqrt(1.5 * dot(dev, dev)),
  };
}

/** Small strain and stress at the barycentric coordinates of B,C,D. */
export function tetraStressAt(
  s: Structure | SparseStructure,
  index: number,
  coordinates: readonly number[]
) {
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || e?.type !== 'tetra')
    throw new RangeError('Expected tetrahedron index');
  const u = e.nodes.map((i) => Array.from(s.displacement.subarray(3 * i, 3 * i + 3)));
  return continuumStress(e, u, tetraGradients(e, barycentric(coordinates), true));
}

/** Small strain and stress at hexahedral coordinates (r,s,t) in [−1,1]³. */
export function hexaStressAt(
  s: Structure | SparseStructure,
  index: number,
  coordinates: readonly number[]
) {
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || e?.type !== 'hexa')
    throw new RangeError('Expected hexahedron index');
  const u = e.nodes.map((i) => Array.from(s.displacement.subarray(3 * i, 3 * i + 3)));
  const x = natural(coordinates);
  const enhanced = e.enhancement
    ? enhancementAt(
        e.hexa,
        e.enhancement,
        x,
        condenseEnhancement(e.enhancement, u, false, false).parameters
      )
    : undefined;
  return continuumStress(e, u, hexaGradients(e.hexa, x), enhanced);
}

/** Vibration mode of a constrained structure. */
export interface StructuralMode {
  /** Natural frequency in Hz. */
  frequency: number;
  /** Mass-normalized displacement mode, including zeros at fixed axes. */
  shape: Float64Array;
}

/** Undamped free vibration, ordered by increasing frequency. */
export function structureModes(s: Structure): StructuralMode[] {
  const { free, stiffness, mass } = s;
  return eigenmodes(
    free,
    stiffness,
    (i, j) => s.massMatrix?.get(i, j) ?? (i === j ? mass[Math.floor(i / 3)]! : 0)
  );
}
