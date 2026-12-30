/** Two- and three-node absolute nodal coordinate beams, with consistent
 * translational and director inertia. */
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { cross } from '../collision/vector';
import { readValue, requireRecord } from '../world/validate';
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
import { beamCoordinates, checkBeam } from './ancf-beam-kinematics';
import {
  beamPoints,
  beamMass,
  beamElement,
  beamPoint,
  beamSection,
  type AncfBeamMember,
} from './ancf-beam-element';
import { layerAt, prepareLayers, type AncfBeamDefinition } from './ancf-beam-material';
export type {
  AncfBeamElement,
  AncfOrthotropicBeamElement,
  AncfBeamOrthotropy,
  AncfLayeredBeamElement,
  AncfBeamLayer,
  AncfBeamLayerState,
  AncfBeamDefinition,
} from './ancf-beam-material';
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
export interface AncfBeamOptions {
  /** Cubic centerline with two end slopes and linear section directors. */
  readonly interpolation?: 'hermite';
  readonly nodes: readonly AncfBeamNode[];
  readonly elements: readonly AncfBeamDefinition[];
  readonly gravity?: readonly number[];
  readonly damping?: number;
}
/** Nine coordinates: position followed by the Y and Z directors.
 * The centerline tangent is interpolated from the three positions. */
export interface AncfQuadraticBeamNode extends Omit<AncfBeamNode, 'slope' | 'fixed'> {
  readonly slope?: never;
  /** Nine entries in position, Y and Z order. */
  readonly fixed?: readonly boolean[];
}
export interface AncfQuadraticBeamOptions extends Omit<AncfBeamOptions, 'nodes' | 'interpolation'> {
  /** Each element lists three nodes in start, end, midpoint order. */
  readonly interpolation: 'quadratic';
  readonly nodes: readonly AncfQuadraticBeamNode[];
}
export type AncfBeamInput = AncfBeamOptions | AncfQuadraticBeamOptions;

export interface AncfBeam extends Omit<Structure, 'type' | 'stiffness' | 'elements'> {
  readonly type: 'ancf-beam';
  readonly interpolation: 'hermite' | 'quadratic';
  readonly dofsPerNode: 9 | 12;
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
function initialize(options: AncfBeamInput, sparse: boolean): Omit<AncfBeam, 'type'> {
  fields('ANCF beam', options, ['nodes', 'elements', 'gravity', 'damping', 'interpolation']);
  const { nodes, elements, interpolation = 'hermite' } = options;
  if (interpolation !== 'hermite' && interpolation !== 'quadratic')
    throw new RangeError('Unknown ANCF beam interpolation');
  const quadratic = interpolation === 'quadratic';
  const dofsPerNode = quadratic ? 9 : 12;
  const arity = quadratic ? 3 : 2;
  const block = (name: string, x: unknown) =>
    readValue(name, x, { components: dofsPerNode, rule: 'finite' });
  const keys = quadratic
    ? (['position', 'directorY', 'directorZ'] as const)
    : (['position', 'slope', 'directorY', 'directorZ'] as const);
  if (!Array.isArray(nodes) || nodes.length < arity || (!sparse && nodes.length > 128))
    throw new RangeError('Expected at least ' + arity + ' nodes, up to 128 for a dense ANCF beam');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected ANCF beam elements');
  const gravity = options.gravity === undefined ? [0, 0, 0] : vector('gravity', options.gravity);
  const damping =
    options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative');
  const n = dofsPerNode * nodes.length;
  const rest = new Float64Array(n),
    velocity = new Float64Array(n),
    prescribed = new Float64Array(n),
    load = new Float64Array(n);
  const free: number[] = [],
    members: AncfBeamMember[] = [];
  const matrix = new Triplets(n);
  let totalMass = 0;
  for (const [i, node] of nodes.entries()) {
    fields('ANCF beam node', node, [...keys, 'fixed', 'prescribed', 'load', 'velocity', 'mass']);
    const base = dofsPerNode * i;
    for (const [j, key] of keys.entries()) rest.set(vector(key, node[key]), base + 3 * j);
    if (
      node.fixed !== undefined &&
      (!Array.isArray(node.fixed) ||
        node.fixed.length !== dofsPerNode ||
        !Array.from(node.fixed).every((v) => typeof v === 'boolean'))
    )
      throw new TypeError('Expected ' + dofsPerNode + ' ANCF beam restraints');
    if (node.velocity !== undefined) velocity.set(block('velocity', node.velocity), base);
    if (node.load !== undefined) load.set(block('load', node.load), base);
    if (node.prescribed !== undefined) prescribed.set(block('prescribed', node.prescribed), base);
    for (let k = 0; k < dofsPerNode; k++)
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
  for (const input of elements as AncfBeamOptions['elements']) {
    requireRecord('ANCF beam element', input);
    const { height, layers } = prepareLayers(input);
    const ids = input.nodes;
    if (
      !Array.isArray(ids) ||
      ids.length !== arity ||
      new Set(ids).size !== arity ||
      !Array.from(ids).every((i) => Number.isSafeInteger(i) && i >= 0 && i < nodes.length)
    )
      throw new RangeError('Expected ' + arity + ' distinct ANCF beam nodes');
    const dofs = ids.flatMap((i) =>
      Array.from({ length: dofsPerNode }, (_, j) => dofsPerNode * i + j)
    );
    const initial = beamCoordinates(rest, dofs);
    const { materialFrame = 'section', integration = 'selective' } = input;
    if (integration !== 'selective' && integration !== 'full')
      throw new RangeError('Unknown ANCF beam integration');
    if (materialFrame !== 'section' && materialFrame !== 'chrono-10')
      throw new RangeError('Unknown ANCF beam material frame');
    const geometry = {
      interpolation,
      materialFrame,
      integration,
      length: scalar(
        'length',
        input.length === undefined ? Math.hypot(...initial[quadratic ? 3 : 4]!) : input.length
      ),
      width: scalar('width', input.width),
      height,
    };
    checkBeam(geometry, initial);
    // Preserve the existing pointwise fields at the mid-plane. All
    // integration and through-thickness queries use the actual ply data.
    const mid = layerAt(layers, 0);
    const e: AncfBeamMember = {
      ...geometry,
      nodes: ids.slice(),
      dofs,
      initial,
      layers,
      points: layers.flatMap((m) => beamPoints(geometry, initial, m)),
      young: mid.young,
      lambda: mid.lambda,
      shear: mid.shear,
      shearY: mid.shearY,
      shearZ: mid.shearZ,
      alphaDamp: mid.alphaDamp,
      density: mid.density,
      ...(mid.materialAxes ? { materialAxes: mid.materialAxes } : {}),
      ...(mid.orthotropic ? { orthotropic: mid.orthotropic } : {}),
    };
    const inertia = beamMass(e);
    totalMass += scalar('element mass', inertia.total);
    for (let i = 0; i < initial.length; i++)
      for (const k of xyz) {
        const row = dofs[3 * i + k]!;
        load[row]! += inertia.gravity[i]! * gravity[k]!;
        for (let j = 0; j < initial.length; j++)
          matrix.add(row, dofs[3 * j + k]!, inertia.mass[i]![j]!);
      }
    members.push(e);
  }
  const massMatrix = matrix.finish(),
    mass = Float64Array.from({ length: n }, (_, i) => massMatrix.get(i, i));
  if (mass.some((x) => !(x > 0)))
    throw new RangeError('Every ANCF beam node must belong to an element');
  return {
    interpolation,
    dofsPerNode,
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
/** Create a dense Hermite or quadratic ANCF beam. */
export function createAncfBeam(options: AncfBeamInput): AncfBeam {
  return { ...initialize(options, false), type: 'ancf-beam' };
}
/** Sparse version with a reduced Newton system. */
export function createSparseAncfBeam(options: AncfBeamInput): SparseAncfBeam {
  return { ...initialize(options, true), type: 'sparse-ancf-beam' };
}
function check(s: Model, u: Float64Array) {
  if (u.length !== s.rest.length)
    throw new RangeError('Expected ' + s.dofsPerNode + ' values per ANCF beam node');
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

function queryState(s: Model, element: number, t: number) {
  if (!Number.isSafeInteger(element) || !s.elements[element])
    throw new RangeError('Invalid ANCF beam element');
  if (scalar('t', t, 'nonNegative') > 1) throw new RangeError('Point outside ANCF beam element');
  const e = s.elements[element]!;
  const u = beamCoordinates(finite(s.displacement), e.dofs),
    v = beamCoordinates(finite(s.velocity), e.dofs);
  checkBeam(
    e,
    e.initial.map((p, i) => p.map((x, k) => x + u[i]![k]!))
  );
  return { e, u, v };
}

/** World section force and moment on a positive-X cut about the current
 * centerline. Integrates full point stresses in each layer. */
export function ancfBeamSection(s: Model, element: number, t: number) {
  const { e, u, v } = queryState(s, element, t);
  return beamSection(e, t, u, v);
}

/** Position and material tensors at fraction t in [0,1] and normalized
 * transverse coordinates eta and zeta in [-1,1]. Stress is second Piola
 * in material axes. Cauchy stress uses current world axes. */
export function ancfBeamPoint(s: Model, element: number, t: number, eta = 0, zeta = 0) {
  return pointAt(s, element, t, eta, zeta);
}

/** Query a layer by zero-based index from the negative Z face. The
 * local zeta ranges from -1 at its lower face to 1 at its upper face. */
export function ancfBeamLayerPoint(
  s: Model,
  element: number,
  layer: number,
  t: number,
  eta = 0,
  zeta = 0
) {
  if (!Number.isSafeInteger(layer) || layer < 0) throw new RangeError('Invalid ANCF beam layer');
  return pointAt(s, element, t, eta, zeta, layer);
}

function pointAt(s: Model, element: number, t: number, eta: number, zeta: number, index?: number) {
  if (Math.abs(scalar('eta', eta, 'finite')) > 1 || Math.abs(scalar('zeta', zeta, 'finite')) > 1)
    throw new RangeError('Point outside ANCF beam element');
  const { e, u, v } = queryState(s, element, t);
  let z = (zeta * e.height) / 2;
  const layer = index === undefined ? layerAt(e.layers, z) : e.layers[index];
  if (!layer) throw new RangeError('Invalid ANCF beam layer');
  if (index !== undefined)
    z =
      zeta === -1
        ? layer.bottom
        : zeta === 1
          ? layer.top
          : layer.offset + (zeta * layer.thickness) / 2;
  const p = beamPoint(e, t, (eta * e.width) / 2, z, u, v, layer);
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
/** Moment about the current node position from the generalized
 * gradient loads. Pass model.reaction to read a support moment. */
export function ancfBeamMoment(s: Model, node: number, load = s.load) {
  if (!Number.isSafeInteger(node) || node < 0 || s.dofsPerNode * node >= s.rest.length)
    throw new RangeError('Invalid ANCF beam node');
  check(s, load);
  const moment = [0, 0, 0];
  for (let shift = 3; shift < s.dofsPerNode; shift += 3) {
    const j = s.dofsPerNode * node + shift;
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
