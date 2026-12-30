import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import {
  denseTangent,
  sparseSystem,
  sparseTangent,
  type SpatialAdd,
  type SpatialLinearReport,
  type SparseSpatialSolverOptions,
  type SparseSpatialSolveResult,
} from './spatial-linear';
import { readValue } from '../world/validate';
import { fields, finite, scalar, vector } from './common';
import { InvalidDeformation, solveNonlinear } from './nonlinear';
import type { SolidSolverOptions, SolidSolveResult } from './solid';

/** Node of a beam in the plane. */
export interface PlanarBeamNode {
  /** Reference x and y coordinates in metres. */
  readonly position: readonly number[];
  /** Restrain x, y and counterclockwise rotation, respectively. */
  readonly fixed?: readonly boolean[];
  /** Fixed-axis targets in m, m and rad. */
  readonly prescribed?: readonly number[];
  /** Global force components in N and out-of-plane moment in N m. */
  readonly load?: readonly number[];
  /** Additional point mass in kg and rotational inertia in kg m². */
  readonly mass?: number;
  readonly inertia?: number;
}

/** Connection and section data for a planar member. */
export interface PlanarBeamElement {
  readonly nodes: readonly number[];
  readonly young: number;
  readonly area: number;
  /** Second moment of area about z in m⁴. */
  readonly iz: number;
  readonly density: number;
  /** Effective transverse shear rigidity κGA in N. Omit for Euler–Bernoulli. */
  readonly shearRigidity?: number;
}

/** Geometry, loads and controls for a planar beam. */
export interface PlanarBeamOptions {
  readonly nodes: readonly PlanarBeamNode[];
  readonly elements: readonly PlanarBeamElement[];
  /** Global acceleration in m/s². Defaults to zero. */
  readonly gravity?: readonly number[];
  /** Mass-proportional damping in 1/s. */
  readonly damping?: number;
}

interface Member {
  dofs: number[];
  dx: number;
  dy: number;
  length: number;
  axial: number;
  bending: number;
  symmetric: number;
}

/** Assembled planar beam model. */
export interface PlanarBeam {
  readonly type: 'planar-beam';
  /** Reference x, y pairs. Other buffers use x, y, rotation triples. */
  readonly rest: Float64Array;
  readonly elements: readonly Member[];
  readonly free: readonly number[];
  /** Diagonal translational masses in kg and rotary inertias in kg m². */
  readonly mass: Float64Array;
  readonly damping: number;
  readonly load: Float64Array;
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly reaction: Float64Array;
  time: number;
}

/** Result of a planar beam calculation. */
export interface PlanarBeamResult {
  /** Current chord length in m and unwrapped rotation from its reference direction in rad. */
  length: number;
  rotation: number;
  /** Chord strain and tensile force in N. */
  strain: number;
  axialForce: number;
  /** Positive in the left normal direction at the first node, in N. */
  shearForce: number;
  /** Section bending moments at each end in N m, positive for increasing tangent angle. */
  moments: [number, number];
  /** Section curvatures at each end in 1/m. */
  curvatures: [number, number];
}

/** Response of the planar beam at the current state. */
export interface PlanarBeamResponse {
  /** Stored elastic energy in J. */
  elastic: number;
  internal: Float64Array;
  tangent: number[][];
  elements: PlanarBeamResult[];
}

export interface SparsePlanarBeam extends Omit<PlanarBeam, 'type'> {
  readonly type: 'sparse-planar-beam';
}

export interface SparsePlanarBeamResponse extends Omit<PlanarBeamResponse, 'tangent'> {
  /** Full Cartesian tangent with fixed rows and columns included. */
  tangent: CsrMatrix;
}

export type SparsePlanarBeamSolverOptions = SparseSpatialSolverOptions;
export type SparsePlanarBeamSolveResult = SparseSpatialSolveResult;
type Model = PlanarBeam | SparsePlanarBeam;

function pair(name: string, value: unknown): number[] {
  return readValue(name, value, { components: 2, rule: 'finite' });
}

function initialize(options: PlanarBeamOptions, sparse: boolean) {
  fields('planar beam', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2)
    throw new RangeError('Expected at least two planar beam nodes');
  if (!sparse && nodes.length > 512)
    throw new RangeError('Dense planar beam solver requires 2 to 512 nodes');
  if (!Array.isArray(elements) || !elements.length) throw new RangeError('Expected beam elements');
  const gravity = options.gravity === undefined ? [0, 0] : pair('gravity', options.gravity);
  const n = nodes.length * 3;
  const rest = new Float64Array(nodes.length * 2),
    mass = new Float64Array(n),
    load = new Float64Array(n),
    prescribed = new Float64Array(n);
  const free: number[] = [];
  for (const [a, node] of nodes.entries()) {
    fields('planar beam node', node, [
      'position',
      'fixed',
      'load',
      'prescribed',
      'mass',
      'inertia',
    ]);
    rest.set(pair('position', node.position), 2 * a);
    if (node.load !== undefined) load.set(vector('load', node.load), 3 * a);
    if (node.prescribed !== undefined) prescribed.set(vector('prescribed', node.prescribed), 3 * a);
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 3))
      throw new TypeError('Expected three fixed flags');
    const m = node.mass === undefined ? 0 : scalar('mass', node.mass, 'nonNegative');
    const j = node.inertia === undefined ? 0 : scalar('inertia', node.inertia, 'nonNegative');
    mass.set([m, m, j], 3 * a);
    for (let k = 0; k < 3; k++) {
      if (node.fixed !== undefined && typeof node.fixed[k] !== 'boolean')
        throw new TypeError('Expected three fixed flags');
      if (node.fixed?.[k]) continue;
      if (prescribed[3 * a + k] !== 0)
        throw new RangeError('Prescribed displacement requires a fixed axis');
      free.push(3 * a + k);
    }
  }
  const members: Member[] = [];
  for (const beam of elements) {
    fields('planar beam element', beam, [
      'nodes',
      'young',
      'area',
      'iz',
      'density',
      'shearRigidity',
    ]);
    const ids = beam.nodes;
    if (!Array.isArray(ids) || ids.length !== 2 || ids[0] === ids[1])
      throw new RangeError('Expected two distinct beam nodes');
    for (const i of ids)
      if (!Number.isInteger(i) || i < 0 || i >= nodes.length)
        throw new RangeError('Invalid beam node');
    const a = 2 * ids[0]!,
      b = 2 * ids[1]!;
    const dx = rest[b]! - rest[a]!,
      dy = rest[b + 1]! - rest[a + 1]!;
    const length = scalar('beam length', Math.hypot(dx, dy));
    const area = scalar('area', beam.area),
      iz = scalar('iz', beam.iz);
    const young = scalar('young', beam.young),
      density = scalar('density', beam.density);
    const axial = scalar('axial stiffness', (young * area) / length);
    const bending = scalar('bending stiffness', (young * iz) / length);
    const shear =
      beam.shearRigidity === undefined
        ? 0
        : (12 * bending) / (length * scalar('shearRigidity', beam.shearRigidity));
    const symmetric = scalar('symmetric stiffness', (12 * bending) / (1 + shear));
    const dofs: number[] = [];
    for (const i of ids) {
      dofs.push(3 * i, 3 * i + 1, 3 * i + 2);
      mass[3 * i]! += 0.5 * density * area * length;
      mass[3 * i + 1]! += 0.5 * density * area * length;
      mass[3 * i + 2]! += 0.5 * density * iz * length;
    }
    members.push({ dofs, dx, dy, length, axial, bending, symmetric });
  }
  if (!mass.every((m) => m > 0 && Number.isFinite(m)))
    throw new RangeError('Expected positive mass and inertia at each beam node');
  for (let i = 0; i < n; i++) if (i % 3 !== 2) load[i]! += mass[i]! * gravity[i % 3]!;
  return {
    rest,
    mass,
    load: finite(load),
    free,
    elements: members,
    prescribed,
    previousLoad: new Float64Array(n),
    displacement: new Float64Array(n),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    time: 0,
  };
}

/** Initialize a planar beam from its nodes and members. */
export function createPlanarBeam(options: PlanarBeamOptions): PlanarBeam {
  return { ...initialize(options, false), type: 'planar-beam' };
}

/** Initialize a planar frame with sparse tangent assembly. */
export function createSparsePlanarBeam(options: PlanarBeamOptions): SparsePlanarBeam {
  return { ...initialize(options, true), type: 'sparse-planar-beam' };
}

const turnGradient = [0, 0, -1, 0, 0, 1];

/** Energy, gradient and exact Cartesian Hessian of the corotational element. */
function memberResponse(
  e: Member,
  u: Float64Array,
  out: Omit<PlanarBeamResponse, 'tangent'>,
  add: SpatialAdd,
  sections: boolean
): void {
  const { dofs, axial, bending, symmetric } = e;
  const a = dofs[0]!,
    b = dofs[3]!;
  const du = u[b]! - u[a]!,
    dv = u[b + 1]! - u[a + 1]!;
  const dx = e.dx + du,
    dy = e.dy + dv;
  const length = Math.hypot(dx, dy);
  if (length <= e.length * 1e-12) throw new InvalidDeformation('Collapsed beam chord');
  const c = dx / length,
    s = dy / length;
  const average = 0.5 * (u[a + 2]! + u[b + 2]!);
  const turn = u[b + 2]! - u[a + 2]!;
  // Unwrap the chord rotation on the branch nearest the mean nodal rotation.
  const angle = Math.atan2(s * e.dx - c * e.dy, c * e.dx + s * e.dy);
  const relative = average - angle;
  const offset = Math.atan2(Math.sin(relative), Math.cos(relative));
  if (Math.abs(offset) + 0.5 * Math.abs(turn) >= Math.PI / 2)
    throw new InvalidDeformation(
      'Excessive local beam rotation. Refine the mesh or load increments.'
    );
  // Rationalize l−L to retain tiny axial strains on stiff, slender beams.
  const stretch = ((dx + e.dx) * du + (dy + e.dy) * dv) / (length + e.length);
  const force = axial * stretch;
  const moment = bending * turn;
  const sum = symmetric * offset;
  out.elastic += 0.5 * (force * stretch + moment * turn + sum * offset);
  // Gradients of length, chord angle and mean relative rotation.
  const dl = [-c, -s, 0, c, s, 0];
  const da = [s / length, -c / length, 0, -s / length, c / length, 0];
  const db = da.map((v, i) => (i % 3 === 2 ? 0.5 : -v));
  for (const [i, row] of dofs.entries()) {
    out.internal[row]! += force * dl[i]! + moment * turnGradient[i]! + sum * db[i]!;
    for (const [j, col] of dofs.entries()) {
      // The final terms come from the Hessians of length and chord angle.
      add(
        row,
        col,
        axial * dl[i]! * dl[j]! +
          bending * turnGradient[i]! * turnGradient[j]! +
          symmetric * db[i]! * db[j]! +
          force * length * da[i]! * da[j]! +
          (sum / length) * (dl[i]! * da[j]! + da[i]! * dl[j]!)
      );
    }
  }
  if (!sections) return;
  const ma = moment - 0.5 * sum,
    mb = moment + 0.5 * sum;
  const rigidity = bending * e.length;
  out.elements.push({
    length,
    rotation: average - offset,
    strain: stretch / e.length,
    axialForce: force,
    shearForce: sum / length,
    moments: [ma, mb],
    curvatures: [ma / rigidity, mb / rigidity],
  });
}

function assemble(s: Model, displacement: Float64Array, add: SpatialAdd, sections: boolean) {
  if (displacement.length !== s.mass.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  finite(displacement);
  const out: Omit<PlanarBeamResponse, 'tangent'> = {
    elastic: 0,
    internal: new Float64Array(displacement.length),
    elements: [],
  };
  for (const e of s.elements) memberResponse(e, displacement, out, add, sections);
  finite(out.internal);
  if (!Number.isFinite(out.elastic)) throw new RangeError('Non-finite beam response');
  return out;
}

/** Evaluate the current response of a planar beam. */
export function planarBeamResponse(
  s: PlanarBeam,
  displacement: Float64Array = s.displacement
): PlanarBeamResponse {
  if (s.type !== 'planar-beam') throw new TypeError('Expected a dense planar beam');
  const matrix = denseTangent(s.mass.length);
  return { ...assemble(s, displacement, matrix.add, true), tangent: matrix.finish() };
}

/** Evaluate member loads, strain energy and the sparse tangent at a displacement. */
export function sparsePlanarBeamResponse(
  s: SparsePlanarBeam,
  displacement: Float64Array = s.displacement
): SparsePlanarBeamResponse {
  const matrix = sparseTangent(s.mass.length);
  return { ...assemble(s, displacement, matrix.add, true), tangent: matrix.finish() };
}

function solve(s: PlanarBeam, options: SolidSolverOptions, dt?: number): SolidSolveResult {
  if (s.type !== 'planar-beam') throw new TypeError('Expected a dense planar beam');
  const { report } = solveNonlinear(
    s,
    {
      initial: null,
      prescribed: s.prescribed,
      previousLoad: s.previousLoad,
      massPerDof: true,
      incrementalDynamics: true,
      evaluate(u) {
        const matrix = denseTangent(s.mass.length);
        const { elastic, internal } = assemble(s, u, matrix.add, false);
        return { internal, tangent: matrix.finish(), strainEnergy: elastic, history: null };
      },
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  return report;
}

function solveSparse(
  s: SparsePlanarBeam,
  options: SparsePlanarBeamSolverOptions,
  dt?: number
): SparsePlanarBeamSolveResult {
  fields('sparse planar solver', options, [
    'steps',
    'maxIterations',
    'relativeTolerance',
    'absoluteTolerance',
    'linear',
  ]);
  const { linear = {}, ...newton } = options;
  const reports: SpatialLinearReport[] = [];
  const system = sparseSystem(linear, reports);
  const index = new Int32Array(s.mass.length).fill(-1);
  for (const [k, i] of s.free.entries()) index[i] = k;
  const { report } = solveNonlinear(
    s,
    {
      initial: null,
      prescribed: s.prescribed,
      previousLoad: s.previousLoad,
      massPerDof: true,
      incrementalDynamics: true,
      evaluate(u) {
        // Only free coordinates enter the linear system. Assemble all actions
        // to recover constrained reactions, including the imposed-motion inertia.
        const matrix = system(s.free.length);
        const { elastic, internal } = assemble(
          s,
          u,
          (row, col, v) => {
            const i = index[row]!,
              j = index[col]!;
            if (i >= 0 && j >= 0) matrix.add(i, j, v);
          },
          false
        );
        return {
          internal,
          strainEnergy: elastic,
          history: null,
          tangent(inertia, rhs) {
            for (const [i, v] of inertia.entries()) matrix.add(i, i, v);
            return matrix.solve(rhs);
          },
        };
      },
    },
    newton,
    dt
  );
  s.previousLoad.set(s.load);
  return { ...report, linear: reports };
}

/** Increment forces, moments and imposed support motion from their last accepted values. */
export function solvePlanarBeam(s: PlanarBeam, options: SolidSolverOptions = {}): SolidSolveResult {
  return solve(s, options);
}

/** Backward Euler with diagonal mass and nodal rotary inertia. */
export function stepPlanarBeam(
  s: PlanarBeam,
  dt: number,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solve(s, options, dt);
}

/** Static load increments with a reduced sparse tangent and pivoted LU. */
export function solveSparsePlanarBeam(
  s: SparsePlanarBeam,
  options: SparsePlanarBeamSolverOptions = {}
): SparsePlanarBeamSolveResult {
  return solveSparse(s, options);
}

/** Backward Euler with sparse LU and lumped translational and rotary inertia. */
export function stepSparsePlanarBeam(
  s: SparsePlanarBeam,
  dt: number,
  options: SparsePlanarBeamSolverOptions = {}
): SparsePlanarBeamSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSparse(s, options, dt);
}
