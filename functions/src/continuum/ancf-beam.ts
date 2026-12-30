/** Fully parameterized absolute nodal coordinate beam, with consistent
 * translational and director inertia. */
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { cross } from '../collision/vector';
import { readValue } from '../world/validate';
import { fields, finite, scalar, vector } from './common';
import { solveNonlinear, type TrialRate } from './nonlinear';
import { Triplets } from './sparse-solver';
import { solveSparseLU } from './sparse-lu';
import {
  denseTangent,
  sparseTangent,
  type SpatialAdd,
  type SparseSpatialSolverOptions,
} from './spatial-linear';
import type { SolidSolverOptions } from './solid';
import type { Structure } from './structure';
import { eigenmodes } from './modes';
import { sparseStructureModes, type SparseModeOptions } from './sparse-modes';
import {
  beamCoordinates,
  checkBeam,
  beamPoints,
  beamMass,
  beamElement,
  beamPoint,
  type AncfBeamMember,
} from './ancf-beam-element';
export type { AncfBeamMember } from './ancf-beam-element';

/** Position and three initial material gradients, all in world axes. */
export interface AncfBeamNode {
  readonly position: readonly number[];
  readonly slope: readonly number[];
  readonly directorY: readonly number[];
  readonly directorZ: readonly number[];
  /** Twelve entries, in position, slope, Y, Z order. */
  readonly fixed?: readonly boolean[];
  readonly prescribed?: readonly number[];
  readonly load?: readonly number[];
  readonly velocity?: readonly number[];
  /** Additional translational mass in kg. */
  readonly mass?: number;
}
export interface AncfBeamElement {
  readonly nodes: readonly number[];
  /** Nominal material length, defaulting to the initial chord. */
  readonly length?: number;
  /** Nominal full section dimensions along material Y and Z in m. */
  readonly width: number;
  readonly height: number;
  readonly young: number;
  readonly poisson: number;
  readonly density: number;
  /** Multipliers on xy and xz shear stiffness. Defaults are one. */
  readonly shearFactorY?: number;
  readonly shearFactorZ?: number;
  /** Apply shear factors and selective integration in the local reference
   * section frame (default) or fixed reference xyz axes like Chrono 10. */
  readonly materialFrame?: 'section' | 'chrono-10';
  /** Material time constant for Green strain-rate damping, in seconds. */
  readonly alphaDamp?: number;
}
export interface AncfBeamOptions {
  readonly nodes: readonly AncfBeamNode[];
  readonly elements: readonly AncfBeamElement[];
  readonly gravity?: readonly number[];
  readonly damping?: number;
}
export interface AncfBeam extends Omit<Structure, 'type' | 'stiffness' | 'elements'> {
  readonly type: 'ancf-beam';
  readonly elements: readonly AncfBeamMember[];
  readonly massMatrix: CsrMatrix;
  /** Diagonal of the consistent mass matrix. */
  readonly mass: Float64Array;
  readonly totalMass: number;
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
}
export interface SparseAncfBeam extends Omit<AncfBeam, 'type'> {
  readonly type: 'sparse-ancf-beam';
}
type Model = AncfBeam | SparseAncfBeam;
const xyz = [0, 1, 2];
const twelve = (name: string, v: unknown) => readValue(name, v, { components: 12, rule: 'finite' });
function initialize(options: AncfBeamOptions, sparse: boolean) {
  fields('ANCF beam', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2 || (!sparse && nodes.length > 128))
    throw new RangeError('Expected at least two nodes, up to 128 for a dense ANCF beam');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected ANCF beam elements');
  const gravity = options.gravity === undefined ? [0, 0, 0] : vector('gravity', options.gravity);
  const damping =
    options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative');
  const n = 12 * nodes.length;
  const rest = new Float64Array(n),
    velocity = new Float64Array(n),
    prescribed = new Float64Array(n),
    load = new Float64Array(n);
  const free: number[] = [],
    members: AncfBeamMember[] = [];
  const matrix = new Triplets(n);
  let totalMass = 0;
  for (const [i, node] of nodes.entries()) {
    fields('ANCF beam node', node, [
      'position',
      'slope',
      'directorY',
      'directorZ',
      'fixed',
      'prescribed',
      'load',
      'velocity',
      'mass',
    ]);
    const base = 12 * i;
    for (const [j, key] of (['position', 'slope', 'directorY', 'directorZ'] as const).entries())
      rest.set(vector(key, node[key]), base + 3 * j);
    if (
      node.fixed !== undefined &&
      (!Array.isArray(node.fixed) ||
        node.fixed.length !== 12 ||
        !Array.from(node.fixed).every((v) => typeof v === 'boolean'))
    )
      throw new TypeError('Expected twelve ANCF beam restraints');
    if (node.velocity !== undefined) velocity.set(twelve('velocity', node.velocity), base);
    if (node.load !== undefined) load.set(twelve('load', node.load), base);
    if (node.prescribed !== undefined) prescribed.set(twelve('prescribed', node.prescribed), base);
    for (let k = 0; k < 12; k++)
      if (!node.fixed?.[k]) {
        if (prescribed[base + k])
          throw new RangeError('Motion requires fixed ANCF beam coordinates');
        free.push(base + k);
      }
    if (node.mass !== undefined) {
      const mass = scalar('point mass', node.mass, 'nonNegative');
      totalMass += mass;
      for (const k of xyz) {
        matrix.add(base + k, base + k, mass);
        load[base + k]! += mass * gravity[k]!;
      }
    }
  }
  for (const input of elements as readonly AncfBeamElement[]) {
    fields('ANCF beam element', input, [
      'nodes',
      'length',
      'width',
      'height',
      'young',
      'poisson',
      'density',
      'shearFactorY',
      'shearFactorZ',
      'materialFrame',
      'alphaDamp',
    ]);
    const ids = input.nodes;
    if (
      !Array.isArray(ids) ||
      ids.length !== 2 ||
      ids[0] === ids[1] ||
      !Array.from(ids).every((i) => Number.isSafeInteger(i) && i >= 0 && i < nodes.length)
    )
      throw new RangeError('Expected two distinct ANCF beam nodes');
    const dofs = ids.flatMap((i) => Array.from({ length: 12 }, (_, j) => 12 * i + j));
    const initial = beamCoordinates(rest, dofs);
    const { materialFrame = 'section' } = input;
    if (materialFrame !== 'section' && materialFrame !== 'chrono-10')
      throw new RangeError('Unknown ANCF beam material frame');
    const geometry = {
      materialFrame,
      length: scalar(
        'length',
        input.length === undefined ? Math.hypot(...initial[4]!) : input.length
      ),
      width: scalar('width', input.width),
      height: scalar('height', input.height),
    };
    checkBeam(geometry, initial);
    const young = scalar('Young modulus', input.young),
      poisson = scalar('Poisson ratio', input.poisson, 'finite');
    if (!(poisson > -1 && poisson < 0.5))
      throw new RangeError('Expected Poisson ratio between -1 and 0.5');
    const { shearFactorY = 1, shearFactorZ = 1, alphaDamp = 0 } = input;
    const shear = scalar('shear modulus', young / (2 * (1 + poisson)));
    const e: AncfBeamMember = {
      ...geometry,
      nodes: ids.slice(),
      dofs,
      initial,
      points: beamPoints(geometry, initial),
      young,
      lambda: scalar('Lamé coefficient', (2 * shear * poisson) / (1 - 2 * poisson), 'finite'),
      shear,
      shearY: scalar('xy shear', shear * scalar('shearFactorY', shearFactorY)),
      shearZ: scalar('xz shear', shear * scalar('shearFactorZ', shearFactorZ)),
      density: scalar('density', input.density),
      alphaDamp: scalar('alphaDamp', alphaDamp, 'nonNegative'),
    };
    const inertia = beamMass(e);
    totalMass += scalar('element mass', inertia.total);
    for (let i = 0; i < 8; i++)
      for (const k of xyz) {
        const row = dofs[3 * i + k]!;
        load[row]! += inertia.gravity[i]! * gravity[k]!;
        for (let j = 0; j < 8; j++) matrix.add(row, dofs[3 * j + k]!, inertia.mass[i]![j]!);
      }
    members.push(e);
  }
  const massMatrix = matrix.finish(),
    mass = Float64Array.from({ length: n }, (_, i) => massMatrix.get(i, i));
  if (mass.some((x) => !(x > 0)))
    throw new RangeError('Every ANCF beam node must belong to an element');
  return {
    rest,
    displacement: new Float64Array(n),
    velocity,
    reaction: new Float64Array(n),
    load: finite(load),
    free,
    prescribed,
    previousLoad: new Float64Array(n),
    elements: members,
    massMatrix,
    mass,
    totalMass: scalar('total mass', totalMass),
    damping,
    time: 0,
  };
}
/** Create a dense beam with three independent nodal material gradients. */
export function createAncfBeam(options: AncfBeamOptions): AncfBeam {
  return { ...initialize(options, false), type: 'ancf-beam' };
}
/** Sparse version with a reduced Newton system. */
export function createSparseAncfBeam(options: AncfBeamOptions): SparseAncfBeam {
  return { ...initialize(options, true), type: 'sparse-ancf-beam' };
}
function check(s: Model, u: Float64Array) {
  if (u.length !== s.rest.length) throw new RangeError('Expected twelve values per ANCF beam node');
  finite(u);
}

function assemble(s: Model, u: Float64Array, add: SpatialAdd, rate?: TrialRate, D?: SpatialAdd) {
  check(s, u);
  if (rate) check(s, rate.velocity);
  let strainEnergy = 0,
    materialPower = 0;
  const internal = new Float64Array(u.length);
  for (const e of s.elements) {
    const point = beamElement(e, beamCoordinates(u, e.dofs), internal, add, rate, D);
    strainEnergy += point.energy;
    materialPower += point.power;
  }
  return {
    internal: finite(internal),
    strainEnergy: scalar('beam energy', strainEnergy, 'finite'),
    materialPower: scalar('material power', materialPower, 'finite'),
  };
}

function response(s: Model, u: Float64Array, v: Float64Array, add: SpatialAdd, D: SpatialAdd) {
  const result = assemble(s, u, add, { velocity: v, inverseStep: 0 }, D);
  const momentum = s.massMatrix.matvec(Array.from(v));
  const kinetic = 0.5 * v.reduce((a, x, i) => a + x * momentum[i]!, 0);
  return { ...result, kinetic: scalar('kinetic energy', kinetic, 'finite') };
}
/** Compute energies, internal force and independent position and rate derivatives. */
export function ancfBeamResponse(s: AncfBeam, u = s.displacement, velocity = s.velocity) {
  const K = denseTangent(s.rest.length),
    D = denseTangent(s.rest.length);
  return {
    ...response(s, u, velocity, K.add, D.add),
    tangent: K.finish(),
    dampingMatrix: D.finish(),
  };
}
/** Return the complete response with CSR tangent and material damping. */
export function sparseAncfBeamResponse(
  s: SparseAncfBeam,
  u = s.displacement,
  velocity = s.velocity
) {
  const K = sparseTangent(s.rest.length),
    D = sparseTangent(s.rest.length);
  return {
    ...response(s, u, velocity, K.add, D.add),
    tangent: K.finish(),
    dampingMatrix: D.finish(),
  };
}

/** Position and material tensors at fraction t in [0,1] and normalized
 * transverse coordinates eta and zeta in [-1,1]. Stress is second Piola. */
export function ancfBeamPoint(s: Model, element: number, t: number, eta = 0, zeta = 0) {
  if (!Number.isSafeInteger(element) || !s.elements[element])
    throw new RangeError('Invalid ANCF beam element');
  if (
    scalar('t', t, 'nonNegative') > 1 ||
    Math.abs(scalar('eta', eta, 'finite')) > 1 ||
    Math.abs(scalar('zeta', zeta, 'finite')) > 1
  )
    throw new RangeError('Point outside ANCF beam element');
  const e = s.elements[element]!;
  const u = beamCoordinates(finite(s.displacement), e.dofs),
    v = beamCoordinates(finite(s.velocity), e.dofs);
  checkBeam(
    e,
    e.initial.map((p, i) => p.map((x, k) => x + u[i]![k]!))
  );
  const p = beamPoint(e, t, (eta * e.width) / 2, (zeta * e.height) / 2, u, v);
  const position = xyz.map((k) =>
    p.weights.reduce((sum, w, i) => {
      const j = e.dofs[3 * i + k]!;
      return sum + w * (s.rest[j]! + s.displacement[j]!);
    }, 0)
  );
  const velocity = xyz.map((k) =>
    p.weights.reduce((sum, w, i) => sum + w * s.velocity[e.dofs[3 * i + k]!]!, 0)
  );
  return { ...p, position, velocity };
}
/** Generalized load from a concentrated world force on the reference
 * material point, including its lever arm about the centerline. */
export function ancfBeamPointLoad(
  s: Model,
  element: number,
  t: number,
  eta: number,
  zeta: number,
  force: readonly number[]
) {
  const { weights } = ancfBeamPoint(s, element, t, eta, zeta);
  const load = new Float64Array(s.rest.length),
    f = vector('force', force);
  for (const [j, id] of s.elements[element]!.dofs.entries())
    load[id] = weights[Math.floor(j / 3)]! * f[j % 3]!;
  return finite(load);
}
/** Moment about the current node position from the three generalized
 * gradient loads. Pass model.reaction to read a support moment. */
export function ancfBeamMoment(s: Model, node: number, load = s.load) {
  if (!Number.isSafeInteger(node) || node < 0 || 12 * node >= s.rest.length)
    throw new RangeError('Invalid ANCF beam node');
  check(s, load);
  const moment = [0, 0, 0];
  for (const shift of [3, 6, 9]) {
    const j = 12 * node + shift;
    const d = xyz.map((k) => s.rest[j + k]! + s.displacement[j + k]!);
    const term = cross(d, Array.from(load.slice(j, j + 3)));
    for (const k of xyz) moment[k]! += term[k]!;
  }
  return moment;
}

function solve(s: AncfBeam, options: SolidSolverOptions, dt?: number) {
  finite(s.load);
  finite(s.previousLoad);
  const { report } = solveNonlinear(
    s,
    {
      initial: null,
      previousLoad: s.previousLoad,
      prescribed: s.prescribed,
      rateDependent: true,
      massPerDof: true,
      evaluate(u, _, rate) {
        const matrix = denseTangent(s.rest.length);
        const result = assemble(s, u, matrix.add, rate);
        return {
          internal: result.internal,
          history: null,
          tangent: matrix.finish(),
          ...(rate ? {} : { strainEnergy: result.strainEnergy }),
        };
      },
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  return report;
}
function solveSparse(s: SparseAncfBeam, options: SparseSpatialSolverOptions, dt?: number) {
  finite(s.load);
  finite(s.previousLoad);
  const { report } = solveSparseLU(
    s,
    null,
    (u, _, add, rate) => {
      const result = assemble(s, u, add, rate);
      return {
        internal: result.internal,
        elements: null,
        ...(rate ? {} : { staticPotential: result.strainEnergy }),
      };
    },
    options,
    dt,
    true,
    true
  );
  s.previousLoad.set(s.load);
  return report;
}
/** Incremental static equilibrium. */
export function solveAncfBeam(s: AncfBeam, options: SolidSolverOptions = {}) {
  return solve(s, options);
}
/** Sparse LU static equilibrium. */
export function solveSparseAncfBeam(s: SparseAncfBeam, options: SparseSpatialSolverOptions = {}) {
  return solveSparse(s, options);
}
/** Backward Euler with consistent director inertia. */
export function stepAncfBeam(s: AncfBeam, dt: number, options: SolidSolverOptions = {}) {
  scalar('dt', dt);
  return solve(s, options, dt);
}
/** Sparse LU backward Euler with consistent director inertia. */
export function stepSparseAncfBeam(
  s: SparseAncfBeam,
  dt: number,
  options: SparseSpatialSolverOptions = {}
) {
  scalar('dt', dt);
  return solveSparse(s, options, dt);
}

/** Undamped normal modes about the current configuration. */
export function ancfBeamModes(s: AncfBeam) {
  const K = denseTangent(s.rest.length);
  assemble(s, s.displacement, K.add);
  return eigenmodes(s.free, K.finish(), (i, j) => s.massMatrix.get(i, j));
}

/** Lowest undamped modes of a stable ANCF beam with sparse operators. */
export function sparseAncfBeamModes(
  s: SparseAncfBeam,
  count: number,
  options: SparseModeOptions = {}
) {
  const K = sparseTangent(s.rest.length);
  assemble(s, s.displacement, K.add);
  // The modal operator depends on the assembled matrices and constraints only.
  return sparseStructureModes(
    { ...s, type: 'sparse-structure', elements: [], stiffness: K.finish() },
    count,
    options
  );
}
