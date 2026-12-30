// Linear Vlasov beam with independent section centers. The axial and transverse
// fields use the ordinary frame law. Twist has its own C1 Hermite field.
import { multiply, transpose, type CsrMatrix } from '@danielsimonjr/mathts-functions';
import {
  sectorialTaper,
  sectorialShapes,
  sectorialResponse,
  type WarpingEndSection,
  type SectorialTaper,
  type WarpingStation,
} from './warping-taper';
export type { WarpingEndSection, SectorialTaper, WarpingStation } from './warping-taper';
import { readValue } from '../world/validate';
import { fields, finite, gravity, scalar, vector } from './common';
import type { FrameBeamElement, FrameNode } from './frame';
import { beamGeometry, memberGeometry } from './beam-geometry';
import type { FpmBeamElement } from './beam-fpm';
import {
  shapes,
  torsion,
  warpingProfile,
  warpingMatrices,
  warpingCut,
  warpingLoads,
  warpingTorqueIntegral,
  type WarpingProfile,
} from './warping-fpm';
import {
  linearBeamShapes,
  interpolateMass,
  type TimoshenkoMassInterpolation,
  localMatrices,
  sectionResult,
  type BeamSectionResult,
} from './timoshenko';
import { profileMatrices, profileSection, profileShapes } from './tapered-beam';
import { advance, energy, product } from './linear';
import { eigenmodes } from './modes';
import type { StructureIntegrator, StructuralMode } from './structure';
import { Triplets, type SparseSolverOptions, type SparseSolveReport } from './sparse-solver';
import { sparseLinearModes, type SparseModeOptions, type SparseModeReport } from './sparse-modes';

/** Seven DOFs per node. The final scalar is twist per reference length. */
export interface WarpingFrameNode extends FrameNode {
  /** Seven flags. The seventh restrains warping independently of twist. */
  readonly fixed?: readonly boolean[];
  /** World force and moment, then generalized bimoment (N m²). */
  readonly load?: readonly number[];
  /** Elastic restraint against warping in N m³. Zero by default. */
  readonly warpingSpring?: number;
}

/** Independent member loads, including signed endpoint densities. */
export interface WarpingLineLoads {
  /** Local line forces in N/m at A and B as two [fx,fy,fz] triples. */
  readonly forceDensity?: readonly (readonly number[])[];
  /** Constant Y,Z offset (m) for forceDensity. Defaults to the node line. */
  readonly loadCenter?: readonly number[];
  /** Sectorial coordinate at A (m²) at the force application point.
   * An axial load contributes −omega times local mode scale times force density. */
  readonly loadSectorialCoordinate?: number;
  /** Local distributed torque (N m/m) at ends A and B. */
  readonly torqueDensity?: readonly number[];
  /** Local distributed generalized bimoment (N m²/m) at A and B. */
  readonly bimomentDensity?: readonly number[];
}

/** Open section with uniform ordinary data. Each center is an offset from the node line
 * along the member's local Y and Z directions. */
export interface WarpingBeamElement extends Omit<FrameBeamElement, 'endSection'>, WarpingLineLoads {
  /** Sectorial second moment Cw (m⁶), normalized for uncoupled warping. */
  readonly warpingConstant: number;
  /** Optional variation of the sectorial mode, rigidity and inertia. */
  readonly endWarping?: WarpingEndSection;
  /** Sectorial mass per length in kg m³. Defaults to density × Cw. Set zero to omit axial warping inertia. */
  readonly warpingMass?: number;
}

/** Linear frame with restrained warping, consistent mass and optional damping. */
export interface WarpingFrameOptions {
  readonly nodes: readonly WarpingFrameNode[];
  readonly elements: readonly WarpingBeamElement[];
  readonly gravity?: readonly number[];
  readonly damping?: number;
}

/** General reference-line stiffness and inertia with a normalized,
 * independent sectorial mode. Supply endWarping to taper that mode. */
export interface FpmWarpingElement extends Omit<FpmBeamElement, 'formulation'>, WarpingLineLoads {
  /** Equilibrate five section resultants for the prescribed cubic twist. */
  readonly formulation?: 'equilibrated';
  /** Young's modulus for the sectorial strain, Pa. */
  readonly young: number;
  /** Sectorial second moment in m⁶. */
  readonly warpingConstant: number;
  /** Optional variation of the sectorial mode, rigidity and inertia. */
  readonly endWarping?: WarpingEndSection;
  /** Sectorial mass per length in kg m³. Zero omits axial warping inertia. */
  readonly warpingMass: number;
}

/** A warping frame may mix ordinary and fully coupled members. */
export interface WarpingFrameInput extends Omit<WarpingFrameOptions, 'elements'> {
  readonly elements: readonly (WarpingBeamElement | FpmWarpingElement)[];
}

type Matrix = readonly (readonly number[])[];
interface Member extends ReturnType<typeof beamGeometry> {
  readonly massInterpolation?: TimoshenkoMassInterpolation;
  readonly transform: Matrix;
  readonly dofs: readonly number[];
  readonly stiffness: Matrix;
  readonly distributed: Float64Array;
  readonly gravityLoad: Float64Array;
  readonly weightDensity: readonly number[];
  readonly endWeightDensity?: readonly number[];
  readonly coupled?: WarpingProfile;
  readonly rigiditiesPerLength: readonly number[];
  readonly young: number;
  readonly GJ: number;
  readonly ECw: number;
  readonly sectorial?: SectorialTaper;
  /** Coefficient of t (1-t) added to the end-interpolated bimoment density. */
  readonly bimomentCorrection?: number;
  readonly shearCenter: readonly number[];
  readonly massCenter: readonly number[];
  /** Line force and moment about the reference line, including gravity. */
  readonly forceDensity: readonly (readonly number[])[];
  readonly momentDensity: readonly (readonly number[])[];
  /** Torque about the shear center, including all force lever arms. */
  readonly torqueDensity: readonly number[];
  readonly bimomentDensity: readonly number[];
}
interface System {
  readonly rest: Float64Array;
  readonly free: readonly number[];
  readonly elements: readonly Member[];
  /** Nodal forces, moments and bimoments including equivalent member loads. */
  readonly load: Float64Array;
  /** Translation (m), rotation (rad) and section twist derivative (1/m). */
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly reaction: Float64Array;
  readonly damping: number;
  time: number;
}
export interface WarpingFrame extends System {
  readonly type: 'warping-frame';
  readonly stiffness: Matrix;
  readonly mass: Matrix;
}
export interface SparseWarpingFrame extends System {
  readonly type: 'sparse-warping-frame';
  readonly stiffness: CsrMatrix;
  readonly mass: CsrMatrix;
}
type Model = WarpingFrame | SparseWarpingFrame;

const zeros = (n: number) => Array.from({ length: n }, () => new Array<number>(n).fill(0));
const value = (p: readonly number[], t: number) => (1 - t) * p[0]! + t * p[1]!;
const pair = (key: string, v: readonly number[] | undefined) =>
  v === undefined ? [0, 0] : readValue(key, v, { components: 2, rule: 'finite' });
const torque = (center: readonly number[], force: readonly number[]) =>
  center[0]! * force[2]! - center[1]! * force[1]!;

// Congruence from transverse coordinates at S back to the node line:
// vS = v - Sz theta, wS = w + Sy theta. Loads are shifted separately in lineLoading.
function shiftToLine(S: number[], K: number[][], M: number[][]) {
  const y = S[0]!,
    z = S[1]!;
  if (!y && !z) return;
  for (const a of [0, 7]) {
    const i = a + 3;
    for (const A of [K, M]) {
      for (let j = 0; j < 14; j++) A[i]![j]! += y * A[a + 2]![j]! - z * A[a + 1]![j]!;
      for (let j = 0; j < 14; j++) A[j]![i]! += y * A[j]![a + 2]! - z * A[j]![a + 1]!;
    }
  }
}

// Four-point Gauss, exact through degree seven. The highest power in the
// sectorial inertia is seven for linearly scaled modes with varying mass.
function integrateMember(L: number, visit: (t: number, w: number) => void) {
  for (const [x, w] of [
    [0.3399810435848563, 0.6521451548625461],
    [0.8611363115940526, 0.3478548451374539],
  ] as const)
    for (const sign of [-1, 1]) visit(0.5 * (1 + sign * x), (w * L) / 2);
}

type LoadGeometry = Pick<
  Member,
  | 'length'
  | 'shearCenter'
  | 'massCenter'
  | 'profile'
  | 'transverse'
  | 'weightDensity'
  | 'endWeightDensity'
  | 'coupled'
  | 'gravityLoad'
  | 'sectorial'
>;
function lineLoading(e: LoadGeometry, input: WarpingLineLoads) {
  const { length: L, shearCenter: S, massCenter: M, weightDensity: self } = e;
  const { forceDensity, loadCenter, loadSectorialCoordinate, torqueDensity, bimomentDensity } =
    input;
  const P = pair('loadCenter', loadCenter);
  const omega =
    loadSectorialCoordinate === undefined
      ? 0
      : scalar('loadSectorialCoordinate', loadSectorialCoordinate, 'finite');
  if (forceDensity !== undefined && (!Array.isArray(forceDensity) || forceDensity.length !== 2))
    throw new RangeError('Expected two local line force densities');
  const force =
    forceDensity === undefined
      ? [
          [0, 0, 0],
          [0, 0, 0],
        ]
      : [vector('forceDensity', forceDensity[0]), vector('forceDensity', forceDensity[1])];
  const direct = pair('torqueDensity', torqueDensity),
    bending = pair('bimomentDensity', bimomentDensity);
  const q = force.map((f, i) => direct[i]! + torque(P, f) - torque(S, f));
  // A material load point follows the local sectorial amplitude. Its
  // linearly varying axial force produces a quadratic bimoment density.
  const scale = e.sectorial?.scale ?? 1;
  const p = force.map((f, i) => bending[i]! - omega * (i ? scale : 1) * f[0]!);
  const correction = omega * (scale - 1) * (force[1]![0]! - force[0]![0]!);
  const density = (t: number) => value(p, t) + correction * t * (1 - t);
  const distributed = new Float64Array(14);
  if (e.coupled) {
    if (forceDensity !== undefined || q.some(Boolean) || p.some(Boolean))
      distributed.set(
        warpingLoads(e.coupled, (t) => {
          const f = force[0]!.map((x, i) => (1 - t) * x + t * force[1]![i]!);
          return [...f, value(q, t), P[1]! * f[0]!, -P[0]! * f[0]!, density(t)];
        })
      );
  } else if (forceDensity !== undefined || q.some(Boolean) || p.some(Boolean))
    integrateMember(L, (t, weight) => {
      if (forceDensity !== undefined) {
        const U = e.profile ? profileShapes(e.profile, L, t) : linearBeamShapes(t, L, e.transverse);
        const F = force[0]!.map((v, i) => (1 - t) * v + t * force[1]![i]!);
        for (let j = 0; j < 12; j++) {
          if (j % 6 === 3) continue;
          const axial = U[0]![j]! + P[1]! * U[4]![j]! - P[0]! * U[5]![j]!;
          distributed[j + Math.floor(j / 6)]! +=
            weight * (F[0]! * axial + F[1]! * U[1]![j]! + F[2]! * U[2]![j]!);
        }
      }
      const { angle, rate } = shapes(t, L);
      for (const [i, a] of torsion.entries())
        distributed[a]! += weight * (value(q, t) * angle[i]! + density(t) * rate[i]!);
    });
  // Map the end shear loads back to the node line, then add the weight
  // from the consistent mass matrix, which is already on that line.
  for (const a of [0, 7])
    distributed[a + 3]! += S[0]! * distributed[a + 2]! - S[1]! * distributed[a + 1]!;
  for (let i = 0; i < 14; i++) distributed[i]! += e.gravityLoad[i]!;
  // Line mass and first moments are affine, even for a moving centroid.
  const weight = [self, e.endWeightDensity ?? self],
    centers = [M, e.coupled?.profile.end.massCenter ?? M];
  const totalForce = force.map((f, j) => f.map((v, i) => v + weight[j]![i]!));
  const moment = force.map((f, i) => [
    direct[i]! + torque(P, f) + torque(centers[i]!, weight[i]!),
    P[1]! * f[0]! + centers[i]![1]! * weight[i]![0]!,
    -P[0]! * f[0]! - centers[i]![0]! * weight[i]![0]!,
  ]);
  const totalTorque = q.map((v, i) => v + torque(centers[i]!, weight[i]!) - torque(S, weight[i]!));
  if (
    ![...totalForce.flat(), ...moment.flat(), ...totalTorque, ...p, correction].every(
      Number.isFinite
    )
  )
    throw new RangeError('Non-finite member load');
  return {
    distributed: finite(distributed),
    forceDensity: totalForce,
    momentDensity: moment,
    torqueDensity: totalTorque,
    bimomentDensity: p,
    ...(e.sectorial && { bimomentCorrection: correction }),
  };
}

function mapping(ids: readonly number[], basis: Matrix) {
  const transform = zeros(14);
  const dofs = Array.from({ length: 14 }, (_, i) => 7 * ids[Math.floor(i / 7)]! + (i % 7));
  for (const k of [0, 7]) {
    transform[k + 6]![k + 6] = 1;
    for (const offset of [k, k + 3])
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) transform[offset + i]![offset + j] = basis[i]![j]!;
  }
  return { dofs, transform };
}

function coupledMatrices(member: FpmWarpingElement, points: number[][], g: number[]) {
  const {
    warpingConstant,
    endWarping,
    warpingMass,
    young,
    torqueDensity: _q,
    bimomentDensity: _p,
    forceDensity: _f,
    loadCenter: _l,
    loadSectorialCoordinate: _w,
    ...beam
  } = member;
  if (beam.formulation !== undefined && beam.formulation !== 'equilibrated')
    throw new RangeError('Warping FPM requires equilibrated interpolation');
  const E = scalar('young', young);
  const ECw = scalar('warping rigidity', E * scalar('warpingConstant', warpingConstant));
  const mu = scalar('warpingMass', warpingMass, 'nonNegative');
  const geometry = memberGeometry(beam, points);
  const { ids, basis, length: L, profile } = geometry;
  const { dofs, transform } = mapping(ids, basis);
  const coupled = warpingProfile(profile!, L);
  const sectorial = sectorialTaper(endWarping, E, warpingConstant, mu, L);
  const { mass, stiffness } = warpingMatrices(coupled, ECw, mu, sectorial);
  const localG = product(
    transform,
    Float64Array.from(dofs, (i) => g[i % 7] ?? 0)
  );
  const { start, end } = profile!;
  const base = {
    ...geometry,
    ...(sectorial && { sectorial }),
    coupled,
    shearCenter: [0, 0],
    massCenter: start.massCenter,
    weightDensity: Array.from(localG.slice(0, 3), (a) => a * start.inertia[0]!),
    endWeightDensity: Array.from(localG.slice(0, 3), (a) => a * end.inertia[0]!),
    gravityLoad: product(mass, localG),
  };
  const data: Member = {
    ...base,
    ...lineLoading(base, member),
    ids: [...ids],
    transform,
    dofs,
    stiffness,
    young: E,
    ECw,
    GJ: start.rigidity[3]!,
    rigiditiesPerLength: [0, 3, 4, 5].map((i) => start.rigidity[i]! / L),
  };
  return { data, mass, stiffness, transform };
}

function matrices(member: WarpingBeamElement | FpmWarpingElement, points: number[][], g: number[]) {
  if ('rigidityMatrix' in member) return coupledMatrices(member, points, g);
  const {
    warpingConstant,
    endWarping,
    warpingMass,
    torqueDensity: _q,
    bimomentDensity: _p,
    forceDensity: _f,
    loadCenter: _l,
    loadSectorialCoordinate: _w,
    shearCenter,
    massInterpolation: mode,
    ...beam
  } = member;
  if ('endSection' in beam) throw new RangeError('Warping members do not support endSection');
  const S = pair('shearCenter', shearCenter),
    M = pair('massCenter', beam.massCenter);
  const arm = M.map((x, i) => x - S[i]!);
  const lineMass = scalar('line mass', beam.density * beam.area);
  // The ordinary law carries axial displacement on the node line and
  // transverse displacements at S. A center input activates rotary inertia.
  const geometry = beamGeometry(
    shearCenter === undefined ? beam : { ...beam, massCenter: M },
    points
  );
  const { ids, basis, length: L, profile, transverse } = geometry;
  const { young, shear, area, iy, iz, density } = beam;
  const Cw = scalar('warpingConstant', warpingConstant);
  const mu = scalar(
    'warpingMass',
    warpingMass === undefined ? density * Cw : warpingMass,
    'nonNegative'
  );
  const polar =
    lineMass * (arm[0]! ** 2 + arm[1]! ** 2) +
    scalar(
      'polar inertia',
      beam.massInertia === undefined
        ? density * (iy + iz)
        : beam.massInertia[0]! + beam.massInertia[1]!
    );
  const GJ = scalar('torsional rigidity', shear * beam.torsion);
  const ECw = scalar('warping rigidity', young * Cw);
  const sectorial = sectorialTaper(endWarping, young, Cw, mu, L);
  const { dofs, transform } = mapping(ids, basis);
  const mass = zeros(14),
    stiffness = zeros(14);
  // Preserve the ordinary axial and bending fields. The two old linear
  // twist coordinates are replaced by a four-coordinate field.
  const ordinary = profile ? profileMatrices(profile, L) : localMatrices(beam, L, transverse);
  const massInterpolation = interpolateMass(mode, member, L, transverse, ordinary.mass);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      if (i % 6 === 3 || j % 6 === 3) continue;
      const a = i + Math.floor(i / 6),
        b = j + Math.floor(j / 6);
      stiffness[a]![b] = ordinary.stiffness[i]![j]!;
      mass[a]![b] = ordinary.mass[i]![j]!;
    }
  integrateMember(L, (t, weight) => {
    const { angle: N, rate: D, curvature: B } = shapes(t, L);
    if (profile && arm.some(Boolean)) {
      const U = profileShapes(profile, L, t);
      for (let j = 0; j < 12; j++) {
        if (j % 6 === 3) continue;
        const b = j + Math.floor(j / 6),
          v = U[1]![j]!,
          w = U[2]![j]!;
        // At M the transverse velocity is (vS - dz theta, wS + dy theta).
        // The pure translation and axial eccentricity terms are already
        // in ordinary.mass. The parallel-axis square enters polar above.
        const m = weight * lineMass * (arm[0]! * w - arm[1]! * v);
        for (const [i, a] of torsion.entries()) {
          mass[a]![b]! += m * N[i]!;
          mass[b]![a]! += m * N[i]!;
        }
      }
    }
    const mode = sectorial && sectorialShapes(sectorial, t, D, B);
    const H = mode?.H ?? ECw,
      gradient = mode?.gradient ?? B,
      m = mode?.mass ?? mu;
    for (const [i, a] of torsion.entries()) {
      for (const [j, b] of torsion.entries()) {
        stiffness[a]![b]! += weight * (GJ * (D[i]! * D[j]!) + H * (gradient[i]! * gradient[j]!));
        mass[a]![b]! += weight * (polar * (N[i]! * N[j]!) + m * (D[i]! * D[j]!));
      }
    }
  });
  shiftToLine(S, stiffness, mass);
  const acceleration = Float64Array.from(dofs, (i) => g[i % 7] ?? 0);
  const localG = product(transform, acceleration);
  const weight = product(mass, localG);
  const self = Array.from(localG.slice(0, 3), (a) => lineMass * a);

  const base = {
    ...geometry,
    ...(sectorial && { sectorial }),
    ...(massInterpolation && { massInterpolation }),
    shearCenter: S,
    massCenter: M,
    weightDensity: self,
    gravityLoad: weight,
  };
  const data: Member = {
    ...base,
    ...lineLoading(base, member),
    ids: [...ids],
    transform,
    dofs,
    stiffness,
    young,
    GJ,
    ECw,
    rigiditiesPerLength: [(young * area) / L, GJ / L, (young * iy) / L, (young * iz) / L],
  };
  return { data, mass, stiffness, transform };
}

function assemble(options: WarpingFrameInput, sparse: true): SparseWarpingFrame;
function assemble(options: WarpingFrameInput, sparse: false): WarpingFrame;
function assemble(options: WarpingFrameInput, sparse: boolean): Model {
  fields('warping frame', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (
    !Array.isArray(nodes) ||
    nodes.length < 2 ||
    (!sparse && nodes.length > 256) ||
    nodes.length > Math.floor(0x7fffffff / 7)
  )
    throw new RangeError('Expected at least two nodes, at most 256 for a dense warping frame');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected warping frame members');
  const n = 7 * nodes.length;
  const K = sparse ? new Triplets(n) : zeros(n),
    M = sparse ? new Triplets(n) : zeros(n);
  function add(matrix: Triplets | number[][], i: number, j: number, x: number) {
    if (matrix instanceof Triplets) matrix.add(i, j, x);
    else matrix[i]![j]! += x;
  }
  const g = options.gravity === undefined ? [0, 0, 0] : gravity(options.gravity);
  const rest = new Float64Array(nodes.length * 3),
    load = new Float64Array(n);
  const free: number[] = [],
    points: number[][] = [],
    assembled: Member[] = [];
  for (const [a, node] of nodes.entries()) {
    fields('warping node', node, ['position', 'mass', 'inertia', 'load', 'fixed', 'warpingSpring']);
    const position = vector('position', node.position);
    points.push(position);
    rest.set(position, 3 * a);
    const offset = 7 * a;
    if (node.load !== undefined)
      load.set(readValue('load', node.load, { components: 7, rule: 'finite' }), offset);
    const m = node.mass === undefined ? 0 : scalar('mass', node.mass, 'nonNegative');
    const inertia =
      node.inertia === undefined
        ? [0, 0, 0]
        : readValue('inertia', node.inertia, { components: 3, rule: 'nonNegative' });
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 7))
      throw new TypeError('Expected seven fixed flags');
    for (let i = 0; i < 7; i++) {
      if (node.fixed !== undefined && typeof node.fixed[i] !== 'boolean')
        throw new TypeError('Expected seven fixed flags');
      const j = offset + i;
      if (!node.fixed?.[i]) free.push(j);
      if (i < 6) add(M, j, j, i < 3 ? m : inertia[i - 3]!);
      if (i < 3) load[j]! += m * g[i]!;
    }
    if (node.warpingSpring !== undefined)
      add(K, offset + 6, offset + 6, scalar('warpingSpring', node.warpingSpring, 'nonNegative'));
  }
  for (const e of elements) {
    const { data, mass, stiffness, transform } = matrices(e, points, g);
    const T = transpose(transform) as number[][];
    const distributed = product(T, data.distributed);
    for (const [j, i] of data.dofs.entries()) load[i]! += distributed[j]!;
    for (const [matrix, local] of [
      [K, stiffness],
      [M, mass],
    ] as const) {
      const block = multiply(multiply(T, local), transform) as number[][];
      for (const [a, i] of data.dofs.entries())
        for (const [b, j] of data.dofs.entries()) add(matrix, i, j, block[a]![b]!);
    }
    assembled.push(data);
  }
  const system = {
    rest,
    free,
    load: finite(load),
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    elements: assembled,
    time: 0,
    displacement: new Float64Array(n),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
  };
  if (K instanceof Triplets && M instanceof Triplets)
    return { ...system, type: 'sparse-warping-frame', mass: M.finish(), stiffness: K.finish() };
  if (
    K instanceof Triplets ||
    M instanceof Triplets ||
    !K.every((r) => r.every(Number.isFinite)) ||
    !M.every((r) => r.every(Number.isFinite))
  )
    throw new RangeError('Invalid warping frame matrices');
  return { ...system, type: 'warping-frame', mass: M, stiffness: K };
}

export function createWarpingFrame(options: WarpingFrameInput): WarpingFrame {
  return assemble(options, false);
}
export function createSparseWarpingFrame(options: WarpingFrameInput): SparseWarpingFrame {
  return assemble(options, true);
}
export function solveWarpingFrame(frame: WarpingFrame): void {
  advance(frame);
}
export function solveSparseWarpingFrame(
  frame: SparseWarpingFrame,
  options: SparseSolverOptions = {}
): SparseSolveReport {
  return advance(frame, undefined, undefined, options)!;
}
function checkStep(frame: Model, dt: number, method: StructureIntegrator) {
  scalar('dt', dt);
  scalar('time', frame.time + dt);
  if (method !== 'implicit-midpoint' && method !== 'backward-euler')
    throw new RangeError('Unknown frame integrator');
}
export function stepWarpingFrame(
  frame: WarpingFrame,
  dt: number,
  method: StructureIntegrator = 'implicit-midpoint'
): void {
  checkStep(frame, dt, method);
  advance(frame, dt, method);
}
export function stepSparseWarpingFrame(
  frame: SparseWarpingFrame,
  dt: number,
  method: StructureIntegrator = 'implicit-midpoint',
  options: SparseSolverOptions = {}
): SparseSolveReport {
  checkStep(frame, dt, method);
  return advance(frame, dt, method, options)!;
}
export function warpingFrameEnergy(frame: Model): { kinetic: number; elastic: number } {
  return energy(frame);
}
export function warpingFrameModes(frame: WarpingFrame): StructuralMode[] {
  return eigenmodes(frame.free, frame.stiffness, (i, j) => frame.mass[i]![j]!);
}
/** The default preconditioner retains the full skyline for narrow
 * frame chains. Explicit preconditioner settings override this choice. */
export function sparseWarpingFrameModes(
  frame: SparseWarpingFrame,
  count: number,
  options: SparseModeOptions = {}
): { modes: StructuralMode[]; report: SparseModeReport } {
  return sparseLinearModes(
    { free: frame.free, stiffness: frame.stiffness, massMatrix: frame.mass },
    count,
    options,
    options.preconditioner === undefined ? 13 : 0
  );
}

function localDisplacement(frame: Model, e: Member) {
  return product(
    e.transform,
    Float64Array.from(e.dofs, (i) => frame.displacement[i]!)
  );
}
function forces(e: Member, u: Float64Array) {
  return finite(product(e.stiffness, u).map((x, i) => x - e.distributed[i]!));
}
/** Replace one member’s line loads, retaining self-weight, nodal loads
 * and motion. Omitted load fields revert to zero. Pass {} to release. */
export function setWarpingFrameLoads(frame: Model, element: number, loads: WarpingLineLoads): void {
  const e = frame.elements[element];
  if (!Number.isSafeInteger(element) || !e) throw new RangeError('Invalid frame element');
  fields('warping line loads', loads, [
    'forceDensity',
    'loadCenter',
    'loadSectorialCoordinate',
    'torqueDensity',
    'bimomentDensity',
  ]);
  const next = lineLoading(e, loads);
  const delta = next.distributed.map((x, i) => x - e.distributed[i]!);
  const updated = finite(
    Float64Array.from(e.dofs, (id, j) => {
      let value = frame.load[id]!;
      for (let i = 0; i < 14; i++) value += e.transform[i]![j]! * delta[i]!;
      return value;
    })
  );
  Object.assign(e, next);
  for (const [j, i] of e.dofs.entries()) frame.load[i] = updated[j]!;
}

/** Local nodal resultants (force, moment, bimoment) with consistent
 * self-weight and distributed loads removed. */
export function warpingFrameForces(frame: Model): Float64Array[] {
  return frame.elements.map((e) => forces(e, localDisplacement(frame, e)));
}

export interface WarpingSectionResult extends BeamSectionResult {
  /** Spatial derivative of the twist rate, θ″ (1/m²). */
  readonly twistRateGradient: number;
  /** Properties and gradient of a tapered sectorial mode. */
  readonly sectorial?: WarpingStation;
  /** Conjugate to a positive-end change of θ′ (N m²). ECw θ″ for a uniform mode. */
  readonly bimoment: number;
  /** Torsion resultant of the six-strain law, including coupling (N m). */
  readonly saintVenantTorque: number;
  /** Torque from the sectorial mode, −ECw θ‴ for uniform data, N m. */
  readonly warpingTorque: number;
  /** Axial displacement −ω θ′ at the requested sectorial coordinate (m). */
  readonly warpingDisplacement: number;
  /** Axial stress from warping alone (Pa), −E ω θ″ for a uniform mode. */
  readonly warpingStress: number;
  /** Total torque about the shear center. moment[0] is about the node line. */
  readonly shearCenterTorque: number;
  /** Static force and moment on the node line, including distributed loads. */
  readonly equilibratedForce: readonly number[];
  readonly equilibratedMoment: readonly number[];
  /** Static torque about the shear center and generalized bimoment. */
  readonly equilibratedTorque: number;
  readonly equilibratedBimoment: number;
}

/** Sample a section at fractional distance t. The sectorial coordinate
 * is in m², signed relative to the warping function at A. */
export function warpingFrameSection(
  frame: Model,
  element: number,
  t: number,
  sectorialCoordinate = 0
): WarpingSectionResult {
  const e = frame.elements[element];
  if (!Number.isSafeInteger(element) || !e) throw new RangeError('Invalid frame element');
  const omega = scalar('sectorialCoordinate', sectorialCoordinate, 'finite');
  const u = localDisplacement(frame, e),
    L = e.length;
  const i = 3 * e.ids[0]!,
    origin = Array.from(frame.rest.slice(i, i + 3));
  // Set the old twist to zero when evaluating the other five modes.
  const v = [...u.slice(0, 6), ...u.slice(7, 13)];
  const sy = e.shearCenter[0]!,
    sz = e.shearCenter[1]!;
  for (const j of [0, 6]) {
    v[j + 1]! -= sz * v[j + 3]!;
    v[j + 2]! += sy * v[j + 3]!;
    v[j + 3] = 0;
  }
  const result = e.coupled
    ? warpingCut(e.coupled, t, origin, e.basis, u)
    : e.profile
      ? profileSection(e.profile, t, L, origin, e.basis, v)
      : sectionResult(t, L, origin, e.basis, v, e.rigiditiesPerLength, e.transverse);
  const shapesAt = shapes(t, L);
  const field = (N: number[]) => torsion.reduce((sum, j, k) => sum + N[k]! * u[j]!, 0);
  const angle = field(shapesAt.angle),
    rate = field(shapesAt.rate),
    curvature = field(shapesAt.curvature);
  const taper = e.sectorial;
  const mode = taper && sectorialResponse(taper, L, t, rate, curvature, field(shapesAt.third));
  const bimoment = mode?.bimoment ?? e.ECw * curvature,
    saintVenantTorque = e.coupled ? result.moment[0]! : e.GJ * rate,
    warpingTorque = mode?.torque ?? -e.ECw * field(shapesAt.third);
  const warpingDisplacement = -omega * (mode?.station.modeScale ?? 1) * rate,
    warpingStress =
      -(mode?.station.young ?? e.young) * omega * (mode?.station.modeGradient ?? curvature);
  // In static equilibrium (T - p)' = -q, B' = T_section + T_mode - T.
  // Use the weak end actions to retain the exact effect of line loads.
  const f = forces(e, u),
    x = t * L,
    q = e.torqueDensity,
    p = e.bimomentDensity;
  const extra = e.bimomentCorrection ?? 0;
  const density = (a: number) => value(p, a) + extra * a * (1 - a);
  const qt = value(q, t),
    pt = density(t);
  const left = f[3]! + sz * f[1]! - sy * f[2]!;
  const equilibratedTorque = -left - (x * (q[0]! + qt)) / 2 + pt;
  function cut(s: number) {
    const z = s * L;
    const integrate = (pair: readonly (readonly number[])[], i: number) =>
      (z * ((2 - s) * pair[0]![i]! + s * pair[1]![i]!)) / 2;
    const force = [0, 1, 2].map((i) => -f[i]! - integrate(e!.forceDensity, i));
    const forceIntegral = (i: number) =>
      -z * f[i]! - (z * z * ((3 - s) * e!.forceDensity[0]![i]! + s * e!.forceDensity[1]![i]!)) / 6;
    const moment = [
      -left - (z * (q[0]! + value(q, s))) / 2 + density(s) + torque(e!.shearCenter, force),
      -f[4]! + forceIntegral(2) - integrate(e!.momentDensity, 1),
      -f[5]! - forceIntegral(1) - integrate(e!.momentDensity, 2),
    ];
    return { force, moment };
  }
  const { force: equilibratedForce, moment: equilibratedMoment } = cut(t);
  let torsionIntegral = e.coupled
    ? warpingTorqueIntegral(e.coupled, t, u, (s) => {
        const r = cut(s);
        return [...r.force, ...r.moment];
      })
    : e.GJ * (angle - u[3]!);
  if (taper?.gradient)
    integrateMember(x, (r, w) => {
      const y = t * r,
        D = shapes(y, L);
      torsionIntegral +=
        w *
        sectorialResponse(taper, L, y, field(D.rate), field(D.curvature), field(D.third)).station
          .modeTorque;
    });
  const equilibratedBimoment =
    -f[6]! +
    torsionIntegral +
    left * x +
    (x * x * (2 * q[0]! + qt)) / 6 -
    (x * (p[0]! + pt)) / 2 -
    (x * extra * t * t) / 6;
  const shearCenterTorque = saintVenantTorque + warpingTorque;
  result.rotation[0] = angle;
  result.curvature[0] = rate;
  result.moment[0] = shearCenterTorque + torque(e.shearCenter, result.force);
  // Return all interpolated displacement and strain fields at the node line.
  result.displacement[1]! += sz * angle;
  result.displacement[2]! -= sy * angle;
  result.strain[1]! += sz * rate;
  result.strain[2]! -= sy * rate;
  for (let j = 0; j < 3; j++)
    result.position[j]! += angle * (sz * e.basis[1]![j]! - sy * e.basis[2]![j]!);
  const elasticDensity =
    result.elasticDensity +
    0.5 * ((e.coupled ? 0 : saintVenantTorque * rate) + (mode?.energy ?? bimoment * curvature));
  if (
    ![
      angle,
      rate,
      curvature,
      bimoment,
      saintVenantTorque,
      warpingTorque,
      result.moment[0],
      ...result.displacement,
      ...result.strain,
      ...result.position,
      shearCenterTorque,
      ...equilibratedForce,
      ...equilibratedMoment,
      warpingDisplacement,
      warpingStress,
      elasticDensity,
      equilibratedTorque,
      equilibratedBimoment,
    ].every(Number.isFinite)
  )
    throw new RangeError('Non-finite warping result');
  return {
    ...result,
    ...(mode && { sectorial: mode.station }),
    shearCenterTorque,
    equilibratedForce,
    equilibratedMoment,
    twistRateGradient: curvature,
    elasticDensity,
    bimoment,
    saintVenantTorque,
    warpingTorque,
    warpingDisplacement,
    warpingStress,
    equilibratedTorque,
    equilibratedBimoment,
  };
}
