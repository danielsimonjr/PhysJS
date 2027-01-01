/** Spatial two-node cable with absolute positions and absolute material
 * derivatives. Cubic Hermite interpolation is shared by shape queries,
 * consistent inertia, external loads and nonlinear strain integration. */
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { cross, dot, scale, length } from '../collision/vector';
import { readValue } from '../world/validate';
import { fields, scalar, vector, finite } from './common';
import {
  InvalidDeformation,
  solveNonlinear,
  solveSparseNonlinear,
  type TrialRate,
} from './nonlinear';
import { denseTangent, sparseTangent, type SpatialAdd } from './spatial-linear';
import { solveSparseLU } from './sparse-lu';
import {
  springInput,
  springContributions,
  type AncfCableSpring,
  type CableSpringData,
} from './ancf-spring';
export {
  ancfCableSpringForces,
  type AncfCableSpring,
  type AncfCableSpringPoint,
  type AncfCableSpringResult,
} from './ancf-spring';
import { hingeCoordinates, hingeInput, type AncfCableHinge } from './ancf-hinges';
export {
  ancfCableHingeReactions,
  type AncfCableHinge,
  type AncfCableHingeReaction,
} from './ancf-hinges';
import { frameCoordinates, frameInput, type AncfCableFrame } from './ancf-cable-frame';
export {
  setAncfCableFrames,
  ancfCableFrameReactions,
  type AncfCableFrame,
  type AncfCableFrameReaction,
  type AncfCableGuide,
} from './ancf-cable-frame';
import { Triplets } from './sparse-solver';
import type { SolidSolverOptions, SparseSolidSolverOptions, SparseSolidSolveResult } from './solid';
import type { Structure } from './structure';
import { shape, blend } from './ancf-shape';
import {
  cablePairs,
  selfInput,
  type AncfCableContactMode,
  type AncfCablePairReport,
} from './ancf-self';
export {
  discoverAncfCablePairs,
  type AncfCableCandidate,
  type AncfCableDiscovery,
  type AncfCableLineOptions,
  type AncfCableLineReport,
} from './ancf-discovery';
export { closestAncfCablePair } from './ancf-distance';
export { sampleAncfCablePairs } from './ancf-self';
export type {
  AncfCablePair,
  AncfCableSelfContact,
  AncfCableLineContact,
  AncfCableContactMode,
  AncfCableContactSide,
  AncfCablePairPoint,
  AncfCablePairReport,
} from './ancf-self';
import {
  contactInput,
  advanceContact,
  cableContact,
  type AncfCableContact,
  type AncfCableContactReport,
  type CableContactHistory,
} from './ancf-contact';
export {
  closestAncfCable,
  type AncfCableSphere,
  type AncfCableContact,
  type AncfCableContactPoint,
  type AncfCableContactReport,
} from './ancf-contact';

/** One six- or seven-coordinate ANCF node. Adjacent elements share their material slope (and twist in 7-DOF mode). */
export interface AncfCableNode {
  readonly position: readonly number[];
  /** Initial derivative with respect to unstretched arc length. */
  readonly slope: readonly number[];
  /** Initial twist angle in rad (7-DOF torsional cables only). Defaults to 0. */
  readonly twist?: number;
  /** Initial velocity in m/s followed by the three slope rates in 1/s (and twist rate in rad/s in 7-DOF mode). */
  readonly velocity?: readonly number[];
  /** Translation xyz, then slope xyz (and twist in 7-DOF mode). */
  readonly fixed?: readonly boolean[];
  /** Target changes to position and slope (and twist in 7-DOF mode), on restrained coordinates. */
  readonly prescribed?: readonly number[];
  /** Force (N), generalized force conjugate to slope (N m), and axial torque (N m) in 7-DOF mode. */
  readonly load?: readonly number[];
  /** Additional translational point mass in kg. */
  readonly mass?: number;
  /** Additional lumped nodal torsional inertia in kg m² (7-DOF torsional cables only). */
  readonly rotaryInertia?: number;
}

/** The straight reference supports prestrain. Initial strain is objective.
 * The Chrono force offset is fixed in world axes and intended for comparisons. */
export type AncfCableReference = 'straight' | 'initial-strain' | 'chrono-10';

export interface AncfCableElement {
  /** Select the element's elastic reference. Defaults to straight. */
  readonly reference?: AncfCableReference;
  /** Material time constant (seconds) for axial strain and curvature rates. */
  readonly alphaDamp?: number;
  /** Material time constant (seconds) for torsional strain rate (7-DOF cables). Defaults to alphaDamp. */
  readonly torsionDamp?: number;
  /** Start and end nodes, oriented with the material coordinate. */
  readonly nodes: readonly number[];
  /** Material coordinate length in m, defaulting to the initial chord. */
  readonly length?: number;
  readonly young: number;
  /** Shear modulus in Pa. Supplying shear on all elements activates the 7th nodal twist DOF. */
  readonly shear?: number;
  readonly density: number;
  readonly area: number;
  /** Geometric second moment of area for either bending axis, in m⁴. */
  readonly inertia: number;
  /** Saint-Venant torsion constant J in m⁴ (7-DOF cables). Defaults to 2 * inertia. */
  readonly torsion?: number;
  /** Polar second moment of area I_p in m⁴ (7-DOF cables). Defaults to 2 * inertia. */
  readonly polarInertia?: number;
  /** Dead force per unit unstretched length in world N/m. */
  readonly lineLoad?: readonly number[];
  /** Distributed axial torque per unit unstretched length in N m/m (7-DOF cables). */
  readonly lineTorque?: number;
}

export interface AncfCableOptions {
  /** Optional axial connectors between nodes, material points and supports. */
  readonly springs?: readonly AncfCableSpring[];
  /** Coincident nodes with shared translations and independent slopes. */
  readonly hinges?: readonly AncfCableHinge[];
  /** World-space position and slope direction targets for selected nodes. */
  readonly frames?: readonly AncfCableFrame[];
  /** Prescribed or World-coupled spherical contact probes. */
  readonly sphereContact?: AncfCableContact;
  /** Explicit isolated crossings or automatically discovered line contact. */
  readonly selfContact?: AncfCableContactMode;
  readonly nodes: readonly AncfCableNode[];
  readonly elements: readonly AncfCableElement[];
  /** Uniform acceleration in m/s², default zero. */
  readonly gravity?: readonly number[];
  /** Mass-proportional damping rate, in 1/s. */
  readonly damping?: number;
}

interface Element {
  readonly alphaDamp: number;
  readonly reference: AncfCableReference;
  readonly initial?: readonly number[];
  readonly nodes: readonly number[];
  readonly dofs: readonly number[];
  readonly length: number;
  readonly axial: number;
  readonly bending: number;
  readonly linearDensity: number;
  readonly twistDofs?: readonly [number, number];
  readonly torsionalStiffness?: number;
  readonly polarLinearInertia?: number;
  readonly torsionDamp?: number;
  readonly initialTwistRate?: number;
}

/** Cubic cable with consistent inertia. State vectors have six entries
 * per node (position xyz, slope xyz), or seven (plus twist angle) when torsion is enabled. */
export interface AncfCable extends Omit<Structure, 'type' | 'elements' | 'stiffness'> {
  readonly type: 'ancf-cable';
  /** Number of coordinates per node: 6 (centerline only) or 7 (with nodal twist). */
  readonly dofsPerNode: 6 | 7;
  readonly springs?: readonly CableSpringData[];
  readonly hinges?: readonly AncfCableHinge[];
  frames?: readonly AncfCableFrame[];
  /** Active probe configuration, with centers updated at each committed time step. */
  sphereContact?: AncfCableContact;
  /** Report for the last accepted increment. */
  lastContact?: AncfCableContactReport;
  readonly selfContact?: AncfCableContactMode;
  lastSelfContact?: AncfCablePairReport;
  readonly elements: readonly Element[];
  /** Initial force and energy of elements using the Chrono 10 reference. */
  readonly initialBalance?: { readonly force: Float64Array; readonly energy: number };
  readonly massMatrix: CsrMatrix;
  /** Diagonal of the consistent matrix. Includes both positions and slopes. */
  readonly mass: Float64Array;
  readonly totalMass: number;
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
}
export interface SparseAncfCable extends Omit<AncfCable, 'type'> {
  readonly type: 'sparse-ancf-cable';
}
type Model = AncfCable | SparseAncfCable;
type V = number[];
const xyz = [0, 1, 2];
const nodeVector = (name: string, x: unknown, stride: 6 | 7) =>
  readValue(name, x, { components: stride, rule: 'finite' });

function initialize(options: AncfCableOptions, sparse: boolean) {
  fields('ANCF cable', options, [
    'springs',
    'hinges',
    'frames',
    'nodes',
    'elements',
    'gravity',
    'damping',
    'sphereContact',
    'selfContact',
  ]);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2 || (!sparse && nodes.length > 256))
    throw new RangeError('Expected at least two nodes, up to 256 for a dense cable');
  if (!Array.isArray(elements) || elements.length === 0)
    throw new RangeError('Expected cable elements');
  const hasTorsion = elements.some(
    (el) =>
      el &&
      (el.shear !== undefined ||
        el.torsion !== undefined ||
        el.polarInertia !== undefined ||
        el.torsionDamp !== undefined ||
        el.lineTorque !== undefined)
  );
  const dofsPerNode: 6 | 7 = hasTorsion ? 7 : 6;
  const gravity = options.gravity === undefined ? [0, 0, 0] : vector('gravity', options.gravity);
  const damping =
    options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative');
  const n = dofsPerNode * nodes.length;
  const matrix = new Triplets(n);
  const rest = new Float64Array(n),
    velocity = new Float64Array(n),
    prescribed = new Float64Array(n),
    load = new Float64Array(n);
  const free: number[] = [];
  let totalMass = 0;
  for (const [i, node] of nodes.entries()) {
    fields('cable node', node, [
      'position',
      'slope',
      'twist',
      'mass',
      'rotaryInertia',
      'fixed',
      'prescribed',
      'load',
      'velocity',
    ]);
    if (dofsPerNode === 6 && (node.twist !== undefined || node.rotaryInertia !== undefined))
      throw new RangeError(
        'Node twist and rotaryInertia require shear on cable elements for 7-DOF torsion'
      );
    const base = dofsPerNode * i;
    rest.set(vector('position', node.position), base);
    rest.set(vector('slope', node.slope), base + 3);
    if (dofsPerNode === 7 && node.twist !== undefined)
      rest[base + 6] = scalar('twist', node.twist, 'finite');
    const fixed: readonly boolean[] | undefined = node.fixed;
    if (
      fixed !== undefined &&
      (!Array.isArray(fixed) ||
        fixed.length !== dofsPerNode ||
        !Array.from(fixed).every((x) => typeof x === 'boolean'))
    )
      throw new TypeError(
        dofsPerNode === 7 ? 'Expected seven cable restraints' : 'Expected six cable restraints'
      );
    if (node.prescribed !== undefined)
      prescribed.set(nodeVector('prescribed', node.prescribed, dofsPerNode), base);
    if (node.load !== undefined) load.set(nodeVector('load', node.load, dofsPerNode), base);
    if (node.velocity !== undefined)
      velocity.set(nodeVector('initial velocity', node.velocity, dofsPerNode), base);
    for (let k = 0; k < dofsPerNode; k++)
      if (!fixed?.[k]) {
        if (prescribed[base + k]) throw new RangeError('Motion requires fixed cable coordinates');
        free.push(base + k);
      }
    if (node.mass !== undefined) {
      const m = scalar('point mass', node.mass, 'nonNegative');
      totalMass += m;
      for (const k of xyz) {
        matrix.add(base + k, base + k, m);
        load[base + k]! += m * gravity[k]!;
      }
    }
    if (dofsPerNode === 7 && node.rotaryInertia !== undefined) {
      const jNode = scalar('rotaryInertia', node.rotaryInertia, 'nonNegative');
      matrix.add(base + 6, base + 6, jNode);
    }
  }
  const members: Element[] = [];
  for (const input of elements) {
    fields('cable element', input, [
      'nodes',
      'length',
      'young',
      'shear',
      'area',
      'inertia',
      'torsion',
      'polarInertia',
      'density',
      'lineLoad',
      'lineTorque',
      'alphaDamp',
      'torsionDamp',
      'reference',
    ]);
    const ids: readonly number[] = input.nodes;
    if (
      !Array.isArray(ids) ||
      ids.length !== 2 ||
      ids[0] === ids[1] ||
      !Array.from(ids).every((i) => Number.isSafeInteger(i) && i >= 0 && i < nodes.length)
    )
      throw new RangeError('Expected two distinct cable nodes');
    const dofs = ids.flatMap((i) => Array.from({ length: 6 }, (_, k) => dofsPerNode * i + k));
    const chord = Math.hypot(...xyz.map((k) => rest[dofs[6 + k]!]! - rest[dofs[k]!]!));
    const L = scalar('unstretched length', input.length === undefined ? chord : input.length);
    const area = scalar('area', input.area),
      young = scalar('Young modulus', input.young),
      inertia = scalar('area moment', input.inertia),
      density = scalar('density', input.density);
    const axial = scalar('axial stiffness', young * area);
    const bending = scalar('bending stiffness', young * inertia);
    const linearDensity = scalar('linear density', area * density);
    const mass = scalar('element mass', linearDensity * L);
    totalMass += mass;
    const line = input.lineLoad === undefined ? [0, 0, 0] : vector('lineLoad', input.lineLoad);
    const { reference = 'straight', alphaDamp = 0 } = input;
    if (reference !== 'straight' && reference !== 'initial-strain' && reference !== 'chrono-10')
      throw new RangeError('Invalid ANCF cable reference');
    scalar('alphaDamp', alphaDamp, 'nonNegative');

    let torsionFields:
      | Pick<
          Element,
          | 'twistDofs'
          | 'torsionalStiffness'
          | 'polarLinearInertia'
          | 'torsionDamp'
          | 'initialTwistRate'
        >
      | undefined;
    if (dofsPerNode === 7) {
      if (input.shear === undefined)
        throw new RangeError(
          'Every cable element must supply positive shear modulus when torsion is enabled'
        );
      const shear = scalar('shear', input.shear);
      const J = input.torsion === undefined ? 2 * inertia : scalar('torsion', input.torsion);
      const Ip =
        input.polarInertia === undefined ? 2 * inertia : scalar('polarInertia', input.polarInertia);
      const torsionalStiffness = scalar('torsional stiffness', shear * J);
      const polarLinearInertia = scalar('polar linear inertia', density * Ip);
      const tDamp =
        input.torsionDamp === undefined
          ? alphaDamp
          : scalar('torsionDamp', input.torsionDamp, 'nonNegative');
      const lineTorque =
        input.lineTorque === undefined ? 0 : scalar('lineTorque', input.lineTorque, 'finite');
      const twistDofs: readonly [number, number] = [7 * ids[0]! + 6, 7 * ids[1]! + 6];
      const initialTwistRate =
        reference === 'initial-strain' ? (rest[twistDofs[1]]! - rest[twistDofs[0]]!) / L : 0;
      const rotMass = scalar('element rotary inertia', polarLinearInertia * L);
      matrix.add(twistDofs[0], twistDofs[0], rotMass / 3);
      matrix.add(twistDofs[1], twistDofs[1], rotMass / 3);
      matrix.add(twistDofs[0], twistDofs[1], rotMass / 6);
      matrix.add(twistDofs[1], twistDofs[0], rotMass / 6);
      if (lineTorque !== 0) {
        const halfTorque = 0.5 * lineTorque * L;
        load[twistDofs[0]]! += halfTorque;
        load[twistDofs[1]]! += halfTorque;
      }
      torsionFields = {
        twistDofs,
        torsionalStiffness,
        polarLinearInertia,
        torsionDamp: tDamp,
        ...(reference === 'initial-strain' && { initialTwistRate }),
      };
    }

    const element: Element = {
      nodes: ids.slice(),
      dofs,
      length: L,
      axial,
      bending,
      linearDensity,
      reference,
      alphaDamp,
      ...(torsionFields ?? {}),
    };
    const x = local(rest, undefined, element);
    regular(x, L);
    if (reference === 'initial-strain') {
      const initial = quadrature.map(({ t, axial }) => {
        const { T, R } = shape(t, L);
        const v = blend(x, T);
        return axial ? (dot(v, v) - 1) / 2 : initialCurvature(v, blend(x, R), L);
      });
      members.push({ ...element, initial });
    } else members.push(element);
    // Exact integrals of the four shape functions and their products.
    const weights = [0.5, L / 12, 0.5, -L / 12];
    const block = [
      [156, 22 * L, 54, -13 * L],
      [22 * L, 4 * L * L, 13 * L, -3 * L * L],
      [54, 13 * L, 156, -22 * L],
      [-13 * L, -3 * L * L, -22 * L, 4 * L * L],
    ];
    for (let i = 0; i < 4; i++)
      for (const k of xyz) {
        const id = dofs[3 * i + k]!;
        load[id]! += weights[i]! * (mass * gravity[k]! + L * line[k]!);
        for (let j = 0; j < 4; j++) matrix.add(id, dofs[3 * j + k]!, (mass * block[i]![j]!) / 420);
      }
  }
  const massMatrix = matrix.finish();
  const mass = Float64Array.from({ length: n }, (_, i) => massMatrix.get(i, i));
  if (mass.some((x) => !(x > 0)))
    throw new RangeError('Every cable node must belong to an element');
  const joints =
    options.hinges === undefined
      ? {}
      : { hinges: hingeInput(rest, free, options.hinges, dofsPerNode) };
  const state = {
    dofsPerNode,
    ...joints,
    elements: members,
    ...(options.springs !== undefined && {
      springs: springInput(rest, members, options.springs, dofsPerNode),
    }),
    ...(options.frames !== undefined && {
      frames: frameInput({ rest, free, dofsPerNode, ...joints }, options.frames),
    }),
    ...(options.selfContact !== undefined && {
      selfContact: selfInput(options.selfContact, members, joints.hinges),
    }),
    ...(options.sphereContact !== undefined && {
      sphereContact: contactInput(options.sphereContact, members.length),
    }),
    rest,
    mass,
    massMatrix,
    load: finite(load),
    totalMass: scalar('mass', totalMass),
    free,
    prescribed,
    previousLoad: new Float64Array(n),
    displacement: new Float64Array(n),
    velocity,
    reaction: new Float64Array(n),
    damping,
    time: 0,
  };
  const selected = members.filter((e) => e.reference === 'chrono-10');
  if (!selected.length) return state;
  const trial = assemble({ rest: state.rest, elements: selected }, state.displacement, () => {}, {
    velocity,
    inverseStep: 0,
  });
  return { ...state, initialBalance: { force: trial.internal, energy: trial.strainEnergy } };
}

/** Construct a dense nonlinear ANCF cable. */
export function createAncfCable(options: AncfCableOptions): AncfCable {
  return { type: 'ancf-cable', ...initialize(options, false) };
}
/** Construct a cable whose inertia and force derivatives use sparse storage. */
export function createSparseAncfCable(options: AncfCableOptions): SparseAncfCable {
  return { type: 'sparse-ancf-cable', ...initialize(options, true) };
}

function local(rest: Float64Array, u: Float64Array | undefined, e: Element) {
  return e.dofs.map((id, k) => {
    if (k < 3) return 0;
    if (k >= 6 && k < 9) {
      const a = e.dofs[k - 6]!;
      return rest[id]! - rest[a]! + (u ? u[id]! - u[a]! : 0);
    }
    return rest[id]! + (u?.[id] ?? 0);
  });
}

// A vanishing tangent makes curvature undefined even between quadrature
// points. Bound the quadratic derivative by its three Bernstein controls,
// subdividing only when their component ranges still contain the origin.
function regular(x: V, L: number) {
  const a = x.slice(3, 6),
    b = x.slice(9, 12);
  const mid = xyz.map((k) => (3 * x[k + 6]!) / L - a[k]! - b[k]!);
  const average = (u: V, v: V) => xyz.map((k) => (u[k]! + v[k]!) / 2);
  function check(p: V, q: V, r: V, depth: number) {
    for (const k of xyz)
      if (Math.min(p[k]!, q[k]!, r[k]!) > 1e-10 || Math.max(p[k]!, q[k]!, r[k]!) < -1e-10) return;
    if (depth === 40)
      throw new InvalidDeformation('A cable tangent vanishes or cannot be resolved');
    const u = average(p, q),
      v = average(q, r),
      w = average(u, v);
    check(p, u, w, depth + 1);
    check(w, v, r, depth + 1);
  }
  check(a, mid, b, 0);
}

function point(s: Model, index: number, t: number) {
  if (!Number.isSafeInteger(index) || !s.elements[index])
    throw new RangeError('Invalid cable element index');
  if (!Number.isFinite(t) || t < 0 || t > 1) throw new RangeError('Use a cable parameter in [0,1]');
  const e = s.elements[index]!;
  return { e, ...shape(t, e.length) };
}

/** Section state at fraction t of the element's material length, from node A to B. */
export function ancfCableSection(s: Model, index: number, t: number) {
  const { e, N, T, R } = point(s, index, t);
  const x = local(s.rest, s.displacement, e);
  regular(x, e.length);
  const p = blend(x, N);
  const position = p.map((value, k) => value + s.rest[e.dofs[k]!]! + s.displacement[e.dofs[k]!]!);
  const localVelocity = e.dofs.map((i) => s.velocity[i]!);
  const velocity = blend(localVelocity, N);
  const slope = blend(x, T),
    second = blend(x, R),
    stretch = length(slope);
  const strain = (dot(slope, slope) - 1) / 2;
  const curvatureVector = scale(cross(slope, second), 1 / stretch ** 3);
  const curvature = length(curvatureVector);
  const gradient = bendingGradient(slope, second, T, R, dot(slope, slope), curvature, e.length);
  const strainRate = dot(slope, blend(localVelocity, T));
  const curvatureRate = localVelocity.reduce((sum, v, i) => sum + v * gradient(i), 0);
  let referenceStrain = 0,
    referenceCurvature = 0;
  if (e.reference === 'initial-strain') {
    const x0 = local(s.rest, undefined, e);
    const initialSlope = blend(x0, T);
    referenceStrain = (dot(initialSlope, initialSlope) - 1) / 2;
    referenceCurvature = initialCurvature(initialSlope, blend(x0, R), e.length);
  }
  let twist = 0,
    twistRate = 0,
    torsionStrain = 0,
    torsionStrainRate = 0,
    referenceTorsion = 0,
    torsionalMoment = 0,
    viscousTorsionalMoment = 0;
  if (e.twistDofs) {
    const [ta, tb] = e.twistDofs;
    const restChange = s.rest[tb]! - s.rest[ta]!;
    const change = s.displacement[tb]! - s.displacement[ta]!;
    const wA = s.velocity[ta]!;
    const wB = s.velocity[tb]!;
    twist =
      (1 - t) * (s.rest[ta]! + s.displacement[ta]!) + t * (s.rest[tb]! + s.displacement[tb]!);
    twistRate = (1 - t) * wA + t * wB;
    torsionStrain = (restChange + change) / e.length;
    torsionStrainRate = (wB - wA) / e.length;
    referenceTorsion = e.initialTwistRate ?? 0;
    const GJ = e.torsionalStiffness!;
    torsionalMoment = GJ * (restChange / e.length - referenceTorsion + change / e.length);
    viscousTorsionalMoment = GJ * (e.torsionDamp ?? 0) * torsionStrainRate;
  }
  return {
    position,
    velocity,
    slope,
    tangent: scale(slope, 1 / stretch),
    stretch,
    strain,
    curvatureVector,
    curvature,
    strainRate,
    curvatureRate,
    referenceStrain,
    referenceCurvature,
    axialForce: e.axial * (strain - referenceStrain),
    bendingMoment: e.bending * (curvature - referenceCurvature),
    viscousAxialForce: e.axial * e.alphaDamp * strainRate,
    viscousBendingMoment: e.bending * e.alphaDamp * curvatureRate,
    twist,
    twistRate,
    torsionStrain,
    torsionStrainRate,
    referenceTorsion,
    torsionalMoment,
    viscousTorsionalMoment,
  };
}

/** Generalized nodal load doing the work of a world point force at fraction t. */
export function ancfCablePointLoad(s: Model, index: number, t: number, force: readonly number[]) {
  const { e, N } = point(s, index, t),
    f = vector('force', force);
  const out = new Float64Array(s.load.length);
  for (const [i, id] of e.dofs.entries()) out[id] = f[i % 3]! * N[Math.floor(i / 3)]!;
  return finite(out);
}

/** Generalized nodal load doing the work of an axial point torque (N m) at fraction t on a 7-DOF torsional cable. */
export function ancfCablePointTorque(s: Model, index: number, t: number, torque: number) {
  const { e } = point(s, index, t);
  if (!e.twistDofs)
    throw new RangeError('ancfCablePointTorque requires a 7-DOF torsional ANCF cable');
  const tau = scalar('torque', torque, 'finite');
  const out = new Float64Array(s.load.length);
  out[e.twistDofs[0]] = (1 - t) * tau;
  out[e.twistDofs[1]] = t * tau;
  return finite(out);
}

// Green strain squared is degree eight in the material parameter. Use
// five Gauss points for extension and three for geometric curvature.
const quadrature = [
  ...[0, -1, 1, -2, 2].map((i) => {
    const s = Math.abs(i) === 2 ? 1 : -1;
    const x = i === 0 ? 0 : Math.sign(i) * Math.sqrt((5 + 2 * s * Math.sqrt(10 / 7)) / 9);
    const weight = i === 0 ? 128 / 225 : (322 - 13 * s * Math.sqrt(70)) / 900;
    return { t: (1 + x) / 2, weight: weight / 2, axial: true };
  }),
  ...[0, -1, 1].map((i) => ({
    t: (1 + i * Math.sqrt(0.6)) / 2,
    weight: i ? 5 / 18 : 4 / 9,
    axial: false,
  })),
];

// Curvature is the magnitude of the geometric curvature vector. The
// scalar law has zero bending rate at a straight point. Avoid choosing
// an arbitrary bending axis from roundoff in a rotated straight cable.
function resolved(k: number, L: number) {
  return k * L > 64 * Number.EPSILON;
}
function initialCurvature(v: V, r: V, L: number) {
  const h = cross(v, r);
  const k = Math.sqrt(dot(h, h) / dot(v, v) ** 3);
  return resolved(k, L) ? k : 0;
}
function bendingGradient(v: V, r: V, T: V, R: V, a: number, k: number, L: number) {
  if (!resolved(k, L)) return (_: number) => 0;
  const m = scale(cross(v, r), 1 / (a ** 3 * k));
  const dv = cross(r, m),
    dr = cross(m, v);
  return (i: number) => {
    const n = Math.floor(i / 3),
      d = i % 3;
    return T[n]! * (dv[d]! - (3 * k * v[d]!) / a) + R[n]! * dr[d]!;
  };
}

function assemble(
  s: Pick<Model, 'rest' | 'elements' | 'initialBalance' | 'springs'>,
  u: Float64Array,
  add: SpatialAdd,
  rate?: TrialRate,
  addDamping?: SpatialAdd
) {
  if (u.length !== s.rest.length) throw new RangeError('Invalid cable state length');
  finite(u);
  if (rate) {
    if (rate.velocity.length !== u.length) throw new RangeError('Invalid cable velocity length');
    finite(rate.velocity);
  }
  const internal = new Float64Array(u.length);
  const dampingForce = new Float64Array(u.length);
  let extension = 0,
    bending = 0,
    torsion = 0,
    materialPower = 0;
  for (const e of s.elements) {
    const x = local(s.rest, u, e);
    regular(x, e.length);
    const alpha = rate ? e.alphaDamp : 0;
    for (const [site, sample] of quadrature.entries()) {
      const { T, R } = shape(sample.t, e.length);
      const v = blend(x, T),
        r = blend(x, R);
      const a = dot(v, v),
        b = dot(v, r),
        c = dot(r, r);
      const w = sample.weight * e.length;
      const EA = sample.axial ? w * e.axial : 0;
      const EI = sample.axial ? 0 : w * e.bending;
      const k = EA + EI;
      const reference = e.initial?.[site] ?? 0;
      let strain = (a - 1) / 2;
      if (sample.axial) extension += (EA * (strain - reference) ** 2) / 2;
      else {
        const binormal = cross(v, r);
        strain = Math.sqrt(dot(binormal, binormal) / a ** 3);
        if (reference && !resolved(strain, e.length))
          throw new InvalidDeformation(
            'Initial curvature has no bending direction at a straight section'
          );
        bending += (EI * (strain - reference) ** 2) / 2;
      }
      // 2 ε = a−1 and κ² = (ac−b²)/a³. Differentiate the scalar
      // function of (a,b,c) twice. The second derivatives of a,b,c
      // themselves give the geometric part of the tangent.
      const fa = (EA * (a - 1)) / 4 + EI * (-c / a ** 3 + (1.5 * b * b) / a ** 4);
      const fb = (-EI * b) / a ** 3,
        fc = (0.5 * EI) / a ** 2;
      const faa = EA / 4 + EI * ((3 * c) / a ** 4 - (6 * b * b) / a ** 5),
        fab = (3 * EI * b) / a ** 4,
        fac = -EI / a ** 3;
      const gradient =
        !sample.axial && (reference || alpha)
          ? bendingGradient(v, r, T, R, a, strain, e.length)
          : undefined;
      let speed = 0;
      const columns = e.dofs.map((id, i) => {
        const k = i % 3,
          n = Math.floor(i / 3),
          t = T[n]!,
          u = R[n]!;
        const A = 2 * t * v[k]!,
          B = t * r[k]! + u * v[k]!,
          C = 2 * u * r[k]!;
        const g = gradient ? gradient(i) : sample.axial ? A / 2 : 0;
        const velocity = alpha ? rate!.velocity[id]! : 0;
        speed += g * velocity;
        return { id, k, t, u, A, B, C, g, velocity, Hv: 0 };
      });
      // For either scalar strain s, g = ∂s/∂q and H = ∂g/∂q,
      // f = k (s − s₀ + α gᵀ v) g. The instantaneous loss is k α (gᵀ v)².
      materialPower += k * alpha * speed ** 2;
      for (const [i, p] of columns.entries()) {
        const viscous = k * alpha * speed * p.g;
        dampingForce[p.id]! += viscous;
        internal[p.id]! +=
          viscous + (reference ? k * (strain - reference) * p.g : fa * p.A + fb * p.B + fc * p.C);
        const da = faa * p.A + fab * p.B + fac * p.C;
        const db = fab * p.A + fac * p.B;
        const dc = fac * p.A;
        for (let j = 0; j <= i; j++) {
          const q = columns[j]!;
          let h = da * q.A + db * q.B + dc * q.C;
          if (p.k === q.k)
            h += 2 * fa * p.t * q.t + fb * (p.t * q.u + p.u * q.t) + 2 * fc * p.u * q.u;
          if (reference || alpha) {
            // h = k(g_i g_j + s H_ij), including geometric stiffness.
            const kH = sample.axial
              ? p.k === q.k
                ? k * p.t * q.t
                : 0
              : resolved(strain, e.length)
                ? (h - k * p.g * q.g) / strain
                : 0;
            h += (alpha * speed - reference) * kH;
            if (alpha) {
              p.Hv += kH * q.velocity;
              if (i !== j) q.Hv += kH * p.velocity;
              const d = k * alpha * p.g * q.g;
              h += d * rate!.inverseStep;
              if (addDamping) {
                addDamping(p.id, q.id, d);
                if (i !== j) addDamping(q.id, p.id, d);
              }
            }
          }
          if (!Number.isFinite(h)) throw new InvalidDeformation('Non-finite cable tangent');
          add(p.id, q.id, h);
          if (j !== i) add(q.id, p.id, h);
        }
      }
      // The remaining k α g (H v)ᵀ term is generally nonsymmetric.
      if (alpha)
        for (const p of columns)
          for (const q of columns) {
            const correction = alpha * p.g * q.Hv;
            if (!Number.isFinite(correction))
              throw new InvalidDeformation('Non-finite cable rate tangent');
            add(p.id, q.id, correction);
          }
    }
    if (e.twistDofs) {
      const [ta, tb] = e.twistDofs;
      const L = e.length;
      const invL = 1 / L;
      const GJ = e.torsionalStiffness!;
      const kT = GJ * invL;
      // Subtract the rest angles and the displacements separately. A large common
      // initial twist would otherwise absorb a small relative displacement.
      const dTau =
        (s.rest[tb]! - s.rest[ta]!) / L - (e.initialTwistRate ?? 0) + (u[tb]! - u[ta]!) / L;
      torsion += 0.5 * GJ * L * dTau * dTau;
      const betaT = rate ? (e.torsionDamp ?? 0) : 0;
      const tauDot = betaT ? (rate!.velocity[tb]! - rate!.velocity[ta]!) * invL : 0;
      const mEl = GJ * dTau;
      const mVisc = betaT * GJ * tauDot;
      materialPower += betaT * GJ * L * tauDot * tauDot;
      dampingForce[ta]! -= mVisc;
      dampingForce[tb]! += mVisc;
      internal[ta]! -= mEl + mVisc;
      internal[tb]! += mEl + mVisc;
      const dT = betaT * kT;
      const kEff = kT + dT * (rate ? rate.inverseStep : 0);
      add(ta, ta, kEff);
      add(tb, tb, kEff);
      add(ta, tb, -kEff);
      add(tb, ta, -kEff);
      if (dT && addDamping) {
        addDamping(ta, ta, dT);
        addDamping(tb, tb, dT);
        addDamping(ta, tb, -dT);
        addDamping(tb, ta, -dT);
      }
    }
  }
  const springs = s.springs?.length
    ? springContributions(s.springs, u, internal, dampingForce, add, rate, addDamping)
    : [];
  const springEnergy = springs.reduce((sum, r) => sum + r.energy, 0);
  const springPower = springs.reduce((sum, r) => sum + r.dampingPower, 0);
  const strainEnergy = scalar(
    'strain energy',
    extension + bending + torsion + springEnergy,
    'nonNegative'
  );
  let potential = strainEnergy;
  // Chrono subtracts the stored initial internal force in fixed world
  // coordinates. The work of this constant vector has no tangent.
  if (s.initialBalance) {
    const { force, energy } = s.initialBalance;
    potential -= energy;
    for (let i = 0; i < u.length; i++) {
      internal[i]! -= force[i]!;
      potential -= force[i]! * u[i]!;
    }
    scalar('elastic potential', potential, 'finite');
  }
  return {
    internal: finite(internal),
    extension,
    bending,
    torsion,
    strainEnergy,
    potential,
    dampingForce: finite(dampingForce),
    materialPower: scalar('material power', materialPower + springPower, 'nonNegative'),
    springs,
    springEnergy,
    springPower,
  };
}

// A query evaluates the current geometry at fixed velocity. A trial
// advances the prescribed centers once from the last accepted increment.
interface History {
  readonly displacement: Float64Array;
  readonly sphere?: CableContactHistory;
  readonly pairs?: AncfCableContactMode;
  readonly selfReport?: AncfCablePairReport;
}

function initial(s: Model): History | null {
  if (!s.sphereContact && !s.selfContact) return null;
  return {
    displacement: s.displacement,
    ...(s.sphereContact && {
      sphere: {
        displacement: s.displacement,
        config: contactInput(s.sphereContact, s.elements.length),
      },
    }),
    ...(s.selfContact && { pairs: selfInput(s.selfContact, s.elements, s.hinges) }),
  };
}
function contacts(
  s: Model,
  u: Float64Array,
  prior: History | null,
  result: ReturnType<typeof assemble>,
  add: SpatialAdd,
  v: Float64Array | undefined,
  dt: number,
  rate?: TrialRate,
  advance = false
): History | null {
  if (!prior) return null;
  const next: History = { displacement: u, ...(prior.pairs && { pairs: prior.pairs }) };
  const include = (report: AncfCableContactReport | AncfCablePairReport) => {
    for (const [i, f] of report.load.entries()) result.internal[i]! -= f;
    finite(result.internal);
    result.potential = scalar(
      'contact potential',
      result.potential + report.pressureEnergy,
      'finite'
    );
  };
  let sphere: CableContactHistory | undefined;
  if (prior.sphere) {
    const config = advance ? advanceContact(s, prior.sphere, u, rate) : prior.sphere.config;
    const report = cableContact(s, u, config, v, dt, rate?.inverseStep ?? 0, add);
    include(report);
    sphere = { config, report, displacement: u };
  }
  let selfReport: AncfCablePairReport | undefined;
  if (prior.pairs) {
    selfReport = cablePairs(
      s,
      u,
      prior.pairs,
      v,
      dt,
      rate?.inverseStep ?? 0,
      add,
      advance ? prior.displacement : undefined
    );
    include(selfReport);
  }
  return { ...next, ...(sphere && { sphere }), ...(selfReport && { selfReport }) };
}
function trial(
  s: Model,
  u: Float64Array,
  add: SpatialAdd,
  prior: History | null,
  rate?: TrialRate
) {
  const result = assemble(s, u, add, rate);
  const history = contacts(
    s,
    u,
    prior,
    result,
    add,
    rate?.velocity,
    rate ? 1 / rate.inverseStep : 0,
    rate,
    true
  );
  return {
    internal: result.internal,
    history,
    ...(rate ? {} : { strainEnergy: result.potential }),
  };
}

function commit(s: Model, history: History | null) {
  s.previousLoad.set(s.load);
  if (history?.sphere) {
    s.sphereContact = history.sphere.config;
    s.lastContact = history.sphere.report!;
  }
  if (history?.selfReport) s.lastSelfContact = history.selfReport;
}

function current(
  s: Model,
  u: Float64Array,
  v: Float64Array,
  dt: number,
  result: ReturnType<typeof assemble>,
  add: SpatialAdd
) {
  scalar('contactStep', dt, 'nonNegative');
  const history = contacts(s, u, initial(s), result, add, dt ? v : undefined, dt);
  return { contact: history?.sphere?.report, selfContact: history?.selfReport };
}

function kinetic(s: Model, v: Float64Array) {
  const momentum = s.massMatrix.matvec(Array.from(v));
  return 0.5 * v.reduce((value, x, i) => value + x * momentum[i]!, 0);
}

function damped(s: Model) {
  return (
    s.elements.some((e) => e.alphaDamp > 0 || (e.torsionDamp ?? 0) > 0) ||
    !!s.springs?.some((s) => s.damping > 0)
  );
}

/** Evaluate internal forces, energy and independent position and velocity
 * tangents without updating the model. Excludes global mass damping. */
export function ancfCableResponse(
  s: AncfCable,
  u = s.displacement,
  velocity = s.velocity,
  contactStep = 0
) {
  const matrix = denseTangent(s.rest.length);
  const D = damped(s) ? denseTangent(s.rest.length) : undefined;
  const result = assemble(s, u, matrix.add, { velocity, inverseStep: 0 }, D?.add);
  const contact = current(s, u, velocity, contactStep, result, matrix.add);
  return {
    ...result,
    ...contact,
    kinetic: kinetic(s, velocity),
    tangent: matrix.finish(),
    dampingMatrix: D?.finish(),
  };
}
/** Sparse equivalent with all coordinates, including constrained ones, in CSR. */
export function sparseAncfCableResponse(
  s: SparseAncfCable,
  u = s.displacement,
  velocity = s.velocity,
  contactStep = 0
) {
  const matrix = sparseTangent(s.rest.length);
  const D = damped(s) ? sparseTangent(s.rest.length) : undefined;
  const result = assemble(s, u, matrix.add, { velocity, inverseStep: 0 }, D?.add);
  const contact = current(s, u, velocity, contactStep, result, matrix.add);
  return {
    ...result,
    ...contact,
    kinetic: kinetic(s, velocity),
    tangent: matrix.finish(),
    dampingMatrix: D?.finish(),
  };
}

function projected(c: Model) {
  // Apply any frame restraints to the independent hinge translations.
  // Element and contact evaluations always see the original world state.
  const hinges = c.hinges?.length ? hingeCoordinates(c) : undefined;
  const linked = hinges?.model ?? c;
  const projection =
    c.frames === undefined || (Array.isArray(c.frames) && !c.frames.length)
      ? undefined
      : frameCoordinates(linked);
  const model = projection?.model ?? linked;
  function world(a: Float64Array) {
    const v = projection?.world(a) ?? a;
    return hinges?.world(v) ?? v;
  }
  function evaluate(u: Float64Array, add: SpatialAdd, prior: History | null, rate?: TrialRate) {
    if (!projection && !hinges) return trial(c, u, add, prior, rate);
    const frameAdd = projection?.transform(add) ?? add;
    const result = trial(
      c,
      world(u),
      hinges?.transform(frameAdd) ?? frameAdd,
      prior,
      rate && { velocity: world(rate.velocity), inverseStep: rate.inverseStep }
    );
    const internal = hinges?.force(result.internal) ?? result.internal;
    return { ...result, internal: projection?.local(internal) ?? internal };
  }
  function accept(history: History | null) {
    projection?.accept();
    hinges?.accept();
    commit(c, history);
  }
  return { model, evaluate, accept };
}

function solve(s: AncfCable, options: SolidSolverOptions, dt?: number) {
  finite(s.load);
  finite(s.previousLoad);
  const { model, evaluate, accept } = projected(s);
  const { report, history } = solveNonlinear<History | null>(
    model,
    {
      initial: initial(s),
      massPerDof: true,
      previousLoad: model.previousLoad,
      prescribed: model.prescribed,
      rateDependent: damped(s) || !!s.sphereContact || !!s.selfContact,
      evaluate(u, prior, rate) {
        const matrix = denseTangent(s.rest.length);
        const result = evaluate(u, matrix.add, prior, rate);
        return { ...result, tangent: matrix.finish() };
      },
    },
    options,
    dt
  );
  accept(history);
  return report;
}
function solveSparse(
  s: SparseAncfCable,
  options: SparseSolidSolverOptions,
  dt?: number
): SparseSolidSolveResult {
  finite(s.load);
  finite(s.previousLoad);
  const { model, evaluate, accept } = projected(s);
  if (dt && (damped(s) || s.sphereContact || s.selfContact)) {
    const { report, history } = solveSparseLU<History | null>(
      model,
      initial(s),
      (u, prior, add, rate) => {
        const result = evaluate(u, add, prior, rate);
        return { internal: result.internal, elements: result.history };
      },
      options,
      dt,
      true,
      true
    );
    accept(history);
    return report;
  }
  const { report, history } = solveSparseNonlinear<History | null>(
    model,
    {
      initial: initial(s),
      massPerDof: true,
      previousLoad: model.previousLoad,
      prescribed: model.prescribed,
      evaluate(u, prior, add) {
        return evaluate(u, add, prior);
      },
    },
    options,
    dt
  );
  accept(history);
  return report;
}
/** Incremental static equilibrium of a cubic cable. */
export function solveAncfCable(s: AncfCable, options: SolidSolverOptions = {}) {
  return solve(s, options);
}
/** Incremental equilibrium using reduced sparse Jacobians. */
export function solveSparseAncfCable(s: SparseAncfCable, options: SparseSolidSolverOptions = {}) {
  return solveSparse(s, options);
}
/** Advance a cable with the full consistent mass matrix and backward Euler. */
export function stepAncfCable(s: AncfCable, dt: number, options: SolidSolverOptions = {}) {
  return solve(s, options, scalar('dt', dt));
}
/** Sparse implicit cable dynamics. */
export function stepSparseAncfCable(
  s: SparseAncfCable,
  dt: number,
  options: SparseSolidSolverOptions = {}
) {
  return solveSparse(s, options, scalar('dt', dt));
}
