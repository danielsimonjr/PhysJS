// Linear Vlasov beam on the shear-center line. The axial and transverse
// fields use the ordinary frame law. Twist has its own C1 Hermite field.
import { multiply, transpose, type CsrMatrix } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { fields, finite, gravity, scalar, vector } from './common';
import type { BeamElement, FrameNode } from './frame';
import { beamGeometry } from './beam-geometry';
import { localMatrices, sectionResult, type BeamSectionResult } from './timoshenko';
import { profileMatrices, profileSection } from './tapered-beam';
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

/** Uniform open section with the node line at the shear and mass centers. */
export interface WarpingBeamElement extends Omit<
  BeamElement,
  'endSection' | 'shearCenter' | 'massCenter'
> {
  /** Sectorial second moment Cw (m⁶), normalized for uncoupled warping. */
  readonly warpingConstant: number;
  /** Sectorial mass per length in kg m³. Defaults to density × Cw. Set zero to omit axial warping inertia. */
  readonly warpingMass?: number;
  /** Local distributed torque (N m/m) at ends A and B. */
  readonly torqueDensity?: readonly number[];
  /** Local distributed generalized bimoment (N m²/m) at A and B. */
  readonly bimomentDensity?: readonly number[];
}

/** Linear frame with restrained warping, consistent mass and optional damping. */
export interface WarpingFrameOptions {
  readonly nodes: readonly WarpingFrameNode[];
  readonly elements: readonly WarpingBeamElement[];
  readonly gravity?: readonly number[];
  readonly damping?: number;
}

type Matrix = readonly (readonly number[])[];
interface Member extends ReturnType<typeof beamGeometry> {
  readonly transform: Matrix;
  readonly dofs: readonly number[];
  readonly stiffness: Matrix;
  readonly distributed: Float64Array;
  readonly rigiditiesPerLength: readonly number[];
  readonly young: number;
  readonly GJ: number;
  readonly ECw: number;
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
const torsion = [3, 6, 10, 13];
// DOFs [theta_A, theta'_A, theta_B, theta'_B]. All derivatives below
// are with respect to physical distance along the member.
function shapes(t: number, L: number) {
  const a = 1 - t;
  return {
    angle: [a * a * (1 + 2 * t), L * t * a * a, t * t * (3 - 2 * t), -L * t * t * a],
    rate: [(-6 * t * a) / L, a * (1 - 3 * t), (6 * t * a) / L, t * (3 * t - 2)],
    curvature: [(12 * t - 6) / (L * L), (6 * t - 4) / L, (6 - 12 * t) / (L * L), (6 * t - 2) / L],
    third: [12 / L ** 3, 6 / (L * L), -12 / L ** 3, 6 / (L * L)],
  };
}
const value = (p: readonly number[], t: number) => (1 - t) * p[0]! + t * p[1]!;
function matrices(member: WarpingBeamElement, points: number[][], g: number[]) {
  const { warpingConstant, warpingMass, torqueDensity, bimomentDensity, ...beam } = member;
  // A shifted shear center couples torsion to reference-line shear. A
  // shifted mass similarly couples the translational and twisting fields.
  for (const key of ['endSection', 'shearCenter', 'massCenter'])
    if (key in beam) throw new RangeError('Warping members do not support ' + key);
  const geometry = beamGeometry(beam, points);
  const { ids, basis, length: L, profile, transverse } = geometry;
  const { young, shear, area, iy, iz, density } = beam;
  const Cw = scalar('warpingConstant', warpingConstant);
  const mu = scalar(
    'warpingMass',
    warpingMass === undefined ? density * Cw : warpingMass,
    'nonNegative'
  );
  const polar = scalar(
    'polar inertia',
    beam.massInertia === undefined
      ? density * (iy + iz)
      : beam.massInertia[0]! + beam.massInertia[1]!
  );
  const GJ = scalar('torsional rigidity', shear * beam.torsion);
  const ECw = scalar('warping rigidity', young * Cw);
  const pair = (key: string, v: readonly number[] | undefined) =>
    v === undefined ? [0, 0] : readValue(key, v, { components: 2, rule: 'finite' });
  const q = pair('torqueDensity', torqueDensity),
    p = pair('bimomentDensity', bimomentDensity);
  const transform = zeros(14),
    mass = zeros(14),
    stiffness = zeros(14);
  const dofs = Array.from({ length: 14 }, (_, i) => 7 * ids[Math.floor(i / 7)]! + (i % 7));
  for (const k of [0, 7]) {
    transform[k + 6]![k + 6] = 1;
    for (const offset of [k, k + 3])
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) transform[offset + i]![offset + j] = basis[i]![j]!;
  }
  // Preserve the ordinary axial and bending fields. The two old linear
  // twist coordinates are replaced by a four-coordinate field.
  const ordinary = profile ? profileMatrices(profile, L) : localMatrices(beam, L, transverse);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      if (i % 6 === 3 || j % 6 === 3) continue;
      const a = i + Math.floor(i / 6),
        b = j + Math.floor(j / 6);
      stiffness[a]![b] = ordinary.stiffness[i]![j]!;
      mass[a]![b] = ordinary.mass[i]![j]!;
    }
  const distributed = new Float64Array(14);
  // Exact through degree seven. The highest power is six, from theta².
  for (const [x, w] of [
    [0.3399810435848563, 0.6521451548625461],
    [0.8611363115940526, 0.3478548451374539],
  ] as const)
    for (const sign of [-1, 1]) {
      const t = 0.5 * (1 + sign * x),
        weight = (w * L) / 2;
      const { angle: N, rate: D, curvature: B } = shapes(t, L);
      for (const [i, a] of torsion.entries()) {
        distributed[a]! += weight * (value(q, t) * N[i]! + value(p, t) * D[i]!);
        for (const [j, b] of torsion.entries()) {
          stiffness[a]![b]! += weight * (GJ * (D[i]! * D[j]!) + ECw * (B[i]! * B[j]!));
          mass[a]![b]! += weight * (polar * (N[i]! * N[j]!) + mu * (D[i]! * D[j]!));
        }
      }
    }
  const acceleration = Float64Array.from(dofs, (i) => g[i % 7] ?? 0);
  const weight = product(mass, product(transform, acceleration));
  for (let i = 0; i < 14; i++) distributed[i]! += weight[i]!;
  const data: Member = {
    ...geometry,
    ids: [...ids],
    transform,
    dofs,
    stiffness,
    distributed: finite(distributed),
    young,
    GJ,
    ECw,
    torqueDensity: q,
    bimomentDensity: p,
    rigiditiesPerLength: [(young * area) / L, GJ / L, (young * iy) / L, (young * iz) / L],
  };
  return { data, mass, stiffness, transform };
}

function assemble(options: WarpingFrameOptions, sparse: true): SparseWarpingFrame;
function assemble(options: WarpingFrameOptions, sparse: false): WarpingFrame;
function assemble(options: WarpingFrameOptions, sparse: boolean): Model {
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

export function createWarpingFrame(options: WarpingFrameOptions): WarpingFrame {
  return assemble(options, false);
}
export function createSparseWarpingFrame(options: WarpingFrameOptions): SparseWarpingFrame {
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
/** Local nodal resultants (force, moment, bimoment) with consistent
 * self-weight, line torques and line bimoments removed. */
export function warpingFrameForces(frame: Model): Float64Array[] {
  return frame.elements.map((e) => forces(e, localDisplacement(frame, e)));
}

export interface WarpingSectionResult extends BeamSectionResult {
  /** Spatial derivative of the twist rate, θ″ (1/m²). */
  readonly twistRateGradient: number;
  /** ECw θ″, conjugate to a positive-end change of θ′ (N m²). */
  readonly bimoment: number;
  /** GJ θ′, in N m. */
  readonly saintVenantTorque: number;
  /** −ECw θ‴, in N m. Their sum appears in moment[0]. */
  readonly warpingTorque: number;
  /** Axial displacement −ω θ′ at the requested sectorial coordinate (m). */
  readonly warpingDisplacement: number;
  /** Axial stress −E ω θ″ from warping alone (Pa). */
  readonly warpingStress: number;
  /** Static torque and bimoment recovered from end actions and span loads. */
  readonly equilibratedTorque: number;
  readonly equilibratedBimoment: number;
}

/** Sample a section at fractional distance t. The sectorial coordinate
 * is in m², signed relative to the supplied sectorial warping function. */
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
  v[3] = v[9] = 0;
  const result = e.profile
    ? profileSection(e.profile, t, L, origin, e.basis, v)
    : sectionResult(t, L, origin, e.basis, v, e.rigiditiesPerLength, e.transverse);
  const shapesAt = shapes(t, L);
  const field = (N: number[]) => torsion.reduce((sum, j, k) => sum + N[k]! * u[j]!, 0);
  const angle = field(shapesAt.angle),
    rate = field(shapesAt.rate),
    curvature = field(shapesAt.curvature);
  const bimoment = e.ECw * curvature,
    saintVenantTorque = e.GJ * rate,
    warpingTorque = -e.ECw * field(shapesAt.third);
  const warpingDisplacement = -omega * rate,
    warpingStress = -e.young * omega * curvature;
  // In static equilibrium (T - p)' = -q, B' = GJ theta' - T.
  // Use the weak end actions to retain the exact effect of line loads.
  const f = forces(e, u),
    x = t * L,
    q = e.torqueDensity,
    p = e.bimomentDensity;
  const qt = value(q, t),
    pt = value(p, t);
  const equilibratedTorque = -f[3]! - (x * (q[0]! + qt)) / 2 + pt;
  const equilibratedBimoment =
    -f[6]! +
    e.GJ * (angle - u[3]!) +
    f[3]! * x +
    (x * x * (2 * q[0]! + qt)) / 6 -
    (x * (p[0]! + pt)) / 2;
  result.rotation[0] = angle;
  result.curvature[0] = rate;
  result.moment[0] = saintVenantTorque + warpingTorque;
  const elasticDensity =
    result.elasticDensity + 0.5 * (saintVenantTorque * rate + bimoment * curvature);
  if (
    ![
      angle,
      rate,
      curvature,
      bimoment,
      saintVenantTorque,
      warpingTorque,
      result.moment[0],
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
