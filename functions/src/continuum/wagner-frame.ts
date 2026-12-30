// Restrained torsion with Wagner stretching. The ordinary Vlasov operator
// already contains axial stiffness EA, GJ and sectorial rigidity ECw.
// Integrate only the nonlinear increment to retain the same linear limit.
import { fields, finite, scalar } from './common';
import { readValue } from '../world/validate';
import { product } from './linear';
import {
  denseTangent,
  sparseTangent,
  type SpatialAdd,
  type SparseSpatialSolverOptions,
} from './spatial-linear';
import { solveSparseLU } from './sparse-lu';
import { solveNonlinear, InvalidDeformation } from './nonlinear';
import type { SolidSolverOptions } from './solid';
import { shapes, torsion } from './warping-fpm';
import {
  createSparseWarpingFrame,
  warpingFrameSection,
  setWarpingFrameLoads,
  type WarpingBeamElement,
  type WarpingFrameNode,
  type WarpingFrameOptions,
  type WarpingLineLoads,
  type SparseWarpingFrame,
  type WarpingSectionResult,
} from './warping-frame';

/** Straight, centered, doubly symmetric member with a normalized sectorial mode. */
export interface WagnerBeamElement extends Omit<
  WarpingBeamElement,
  | 'shearCenter'
  | 'elasticCenter'
  | 'massCenter'
  | 'massInertia'
  | 'elasticAngle'
  | 'massAngle'
  | 'iyz'
  | 'shearCoupling'
  | 'massProduct'
> {
  /** Integral of (y² + z²)² dA about the member line, in m⁶. */
  readonly polarFourthMoment: number;
}
export interface WagnerFrameNode extends WarpingFrameNode {
  /** Seven prescribed values on constrained axes. Free entries must be zero. */
  readonly prescribed?: readonly number[];
}
export interface WagnerFrameOptions extends Omit<WarpingFrameOptions, 'elements' | 'nodes'> {
  readonly nodes: readonly WagnerFrameNode[];
  readonly elements: readonly WagnerBeamElement[];
}
interface State extends Omit<SparseWarpingFrame, 'type'> {
  /** Applied nodal load at the last accepted state, including line loads. */
  readonly previousLoad: Float64Array;
  /** Translation, rotation and warping slope targets at constrained DOFs. */
  readonly prescribed: Float64Array;
  /** Per-member E A, E (Iy + Iz), E times the polar fourth moment. */
  readonly wagner: readonly Coefficients[];
}
interface Coefficients {
  readonly EA: number;
  readonly EI: number;
  readonly EI4: number;
}
/** Dense Newton solve. The constant reference operators stay in CSR storage. */
export interface WagnerFrame extends State {
  readonly type: 'wagner-frame';
}
/** Sparse Newton solve and CSR operators. */
export interface SparseWagnerFrame extends State {
  readonly type: 'sparse-wagner-frame';
}
type Model = WagnerFrame | SparseWagnerFrame;
type Element = State['elements'][number];
const linear = (s: Model): SparseWarpingFrame => ({ ...s, type: 'sparse-warping-frame' });
function initialize(options: WagnerFrameOptions) {
  fields('Wagner frame', options, ['nodes', 'elements', 'gravity', 'damping']);
  if (!Array.isArray(options.elements)) throw new RangeError('Expected Wagner frame members');
  const wagner: Coefficients[] = [];
  const elements = options.elements.map(({ polarFourthMoment, ...beam }: WagnerBeamElement) => {
    const I4 = scalar('polarFourthMoment', polarFourthMoment);
    const I = beam.iy + beam.iz;
    if (I4 < (1 - 16 * Number.EPSILON) * I * (I / beam.area))
      throw new RangeError('polarFourthMoment must be at least (iy+iz)² / area');
    wagner.push({
      EA: scalar('axial rigidity', beam.young * beam.area),
      EI: scalar('polar rigidity', beam.young * I),
      EI4: scalar('Wagner rigidity', beam.young * I4),
    });
    return beam;
  });
  if (!Array.isArray(options.nodes)) throw new RangeError('Expected Wagner frame nodes');
  const prescribed = new Float64Array(7 * options.nodes.length);
  const nodes = options.nodes.map(({ prescribed: target, ...node }: WagnerFrameNode, i: number) => {
    if (target !== undefined)
      prescribed.set(
        readValue('Wagner prescribed motion', target, { components: 7, rule: 'finite' }),
        7 * i
      );
    return node;
  });
  const m = createSparseWarpingFrame({ ...options, elements, nodes });
  if (m.free.some((i) => prescribed[i] !== 0))
    throw new RangeError('Prescribed Wagner motion requires fixed axes');
  if (m.elements.some((e) => e.profile || e.coupled))
    throw new RangeError('Expected centered diagonal Wagner sections');
  return { ...m, wagner, prescribed, previousLoad: new Float64Array(m.load.length) };
}
export function createWagnerFrame(options: WagnerFrameOptions): WagnerFrame {
  if (options?.nodes?.length > 256)
    throw new RangeError('Expected at most 256 nodes in a dense Wagner model');
  return { ...initialize(options), type: 'wagner-frame' };
}
export function createSparseWagnerFrame(options: WagnerFrameOptions): SparseWagnerFrame {
  return { ...initialize(options), type: 'sparse-wagner-frame' };
}

// Five Gauss points integrate the degree-eight term (theta')^4 exactly.
function integrate(length: number, visit: (t: number, w: number) => void) {
  const h = 0.5 * length;
  visit(0.5, h * 0.5688888888888889);
  for (const [x, w] of [
    [0.5384693101056831, 0.4786286704993665],
    [0.906179845938664, 0.2369268850561891],
  ] as const) {
    visit(0.5 * (1 - x), h * w);
    visit(0.5 * (1 + x), h * w);
  }
}

// Integrate the axial Green strain a + r² k² / 2 on the reference area,
// where a=e+e²/2. The coefficients below subtract the small-strain term
// explicitly to avoid cancellation near zero extension.
function correction(c: Coefficients, e: number, k: number) {
  const stretch = 1 + e;
  if (!(stretch > 1e-12)) throw new InvalidDeformation('Collapsed or inverted Wagner member');
  const { EA, EI, EI4 } = c,
    a = e * (1 + 0.5 * e),
    k2 = k * k;
  return {
    a,
    energy: 0.5 * EA * e ** 3 * (1 + 0.25 * e) + 0.5 * EI * a * k2 + 0.125 * EI4 * k2 * k2,
    axial: 0.5 * EA * e * e * (3 + e) + 0.5 * EI * stretch * k2,
    torque: (EI * a + 0.5 * EI4 * k2) * k,
    ee: 3 * EA * a + 0.5 * EI * k2,
    ek: EI * stretch * k,
    kk: EI * a + 1.5 * EI4 * k2,
  };
}
function local(e: Element, u: Float64Array) {
  return product(
    e.transform,
    Float64Array.from(e.dofs, (i) => u[i]!)
  );
}
const rate = (D: number[], u: Float64Array) => torsion.reduce((v, i, j) => v + D[j]! * u[i]!, 0);
function integrateElement(e: Element, c: Coefficients, u: Float64Array, add?: SpatialAdd) {
  const L = e.length,
    strain = (u[7]! - u[0]!) / L;
  const action = new Float64Array(14);
  const grad = e.transform[0]!.map((v, j) => (e.transform[7]![j]! - v) / L);
  let energy = 0;
  integrate(L, (t, w) => {
    const D = shapes(t, L).rate;
    const { energy: psi, axial, torque, ee, ek, kk } = correction(c, strain, rate(D, u));
    energy += w * psi;
    action[0]! -= (w * axial) / L;
    action[7]! += (w * axial) / L;
    for (const [j, i] of torsion.entries()) action[i]! += w * D[j]! * torque;
    if (!add) return;
    const twist = grad.map((_, j) =>
      torsion.reduce((v, i, k) => v + D[k]! * e.transform[i]![j]!, 0)
    );
    for (const [i, a] of e.dofs.entries()) {
      if (!grad[i] && !twist[i]) continue;
      for (let j = 0; j <= i; j++) {
        const h =
          w *
          (ee * grad[i]! * grad[j]! +
            ek * (grad[i]! * twist[j]! + twist[i]! * grad[j]!) +
            kk * twist[i]! * twist[j]!);
        if (h === 0) continue;
        const b = e.dofs[j]!;
        add(a, b, h);
        if (i !== j) add(b, a, h);
      }
    }
  });
  return { energy, action };
}

function assemble(s: Model, u: Float64Array, add?: SpatialAdd) {
  if (u.length !== s.load.length) throw new RangeError('Invalid Wagner displacement length');
  finite(u);
  const internal = product(s.stiffness, u);
  let elastic = 0.5 * u.reduce((r, x, i) => r + x * internal[i]!, 0);
  if (add) for (const { row, col, value } of s.stiffness.entries()) add(row, col, value);
  for (const [j, e] of s.elements.entries()) {
    const d = integrateElement(e, s.wagner[j]!, local(e, u), add);
    elastic += d.energy;
    for (const [a, i] of e.dofs.entries()) {
      for (let b = 0; b < 14; b++) internal[i]! += e.transform[b]![a]! * d.action[b]!;
    }
  }
  if (!Number.isFinite(elastic)) throw new InvalidDeformation('Nonfinite Wagner energy');
  return { internal: finite(internal), elastic };
}
/** Internal resultants, strain energy and full tangent in world coordinates. */
export function wagnerFrameResponse(s: WagnerFrame, u = s.displacement) {
  const matrix = denseTangent(s.load.length);
  return { ...assemble(s, u, matrix.add), tangent: matrix.finish() };
}
export function sparseWagnerFrameResponse(s: SparseWagnerFrame, u = s.displacement) {
  const matrix = sparseTangent(s.load.length);
  return { ...assemble(s, u, matrix.add), tangent: matrix.finish() };
}
export function wagnerFrameEnergy(s: Model) {
  const p = product(s.mass, s.velocity);
  const kinetic = 0.5 * s.velocity.reduce((v, x, i) => v + x * p[i]!, 0);
  return {
    kinetic: scalar('kinetic energy', kinetic, 'finite'),
    elastic: assemble(s, s.displacement).elastic,
  };
}

function state(s: Model, dt?: number) {
  if (dt !== undefined) {
    scalar('dt', dt);
    scalar('time', s.time + dt);
    finite(s.velocity);
  }
  finite(s.load);
  finite(s.previousLoad);
  // The shared solver uses massMatrix for every inertial component.
  return { ...s, massMatrix: s.mass, mass: Float64Array.from(s.load, (_, i) => s.mass.get(i, i)) };
}
function solve(s: WagnerFrame, options: SolidSolverOptions, dt?: number) {
  const work = state(s, dt);
  const { report } = solveNonlinear(
    work,
    {
      initial: null,
      previousLoad: s.previousLoad,
      prescribed: s.prescribed,
      evaluate(u) {
        const { elastic, internal, tangent } = wagnerFrameResponse(s, u);
        return { strainEnergy: elastic, internal, tangent, history: null };
      },
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  s.time = work.time;
  return report;
}
function solveSparse(s: SparseWagnerFrame, options: SparseSpatialSolverOptions, dt?: number) {
  const work = state(s, dt);
  const { report } = solveSparseLU(
    work,
    null,
    (u, _history, add) => {
      const { elastic, internal } = assemble(s, u, add);
      return { staticPotential: elastic, internal, elements: null };
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  s.time = work.time;
  return report;
}
/** Equilibrium with optional load increments from the last accepted load. */
export function solveWagnerFrame(s: WagnerFrame, options: SolidSolverOptions = {}) {
  return solve(s, options);
}
export function solveSparseWagnerFrame(
  s: SparseWagnerFrame,
  options: SparseSpatialSolverOptions = {}
) {
  return solveSparse(s, options);
}
/** Implicit backward Euler with consistent inertia. */
export function stepWagnerFrame(s: WagnerFrame, dt: number, options: SolidSolverOptions = {}) {
  return solve(s, options, dt);
}
export function stepSparseWagnerFrame(
  s: SparseWagnerFrame,
  dt: number,
  options: SparseSpatialSolverOptions = {}
) {
  return solveSparse(s, options, dt);
}
export function setWagnerFrameLoads(s: Model, index: number, input: WarpingLineLoads) {
  setWarpingFrameLoads(linear(s), index, input);
}
/** Local end forces including Wagner terms and subtracting distributed loads. */
export function wagnerFrameForces(s: Model) {
  return s.elements.map((e, j) => {
    const u = local(e, s.displacement);
    const { action } = integrateElement(e, s.wagner[j]!, u);
    return finite(product(e.stiffness, u).map((v, i) => v + action[i]! - e.distributed[i]!));
  });
}
export interface WagnerSectionResult extends WarpingSectionResult {
  /** Green axial strain on the member line. */
  readonly axialGreenStrain: number;
  /** Axial-stretch and finite-twist contribution to the total torque in N m. */
  readonly wagnerTorque: number;
}
/** Material section and statically equilibrated resultants at fractional
 * reference distance t. The sectorial coordinate is in square metres. */
export function wagnerFrameSection(
  s: Model,
  index: number,
  t: number,
  sectorialCoordinate = 0
): WagnerSectionResult {
  const cut = warpingFrameSection(linear(s), index, t, sectorialCoordinate);
  const e = s.elements[index]!,
    c = s.wagner[index]!;
  const u = local(e, s.displacement),
    strain = (u[7]! - u[0]!) / e.length;
  const { action } = integrateElement(e, c, u);
  const p = correction(c, strain, cut.curvature[0]!);
  // Equilibrate B' = T_section - T from the element's weak end actions.
  const x = t * e.length;
  let B = cut.equilibratedBimoment - action[6]! + x * action[3]!;
  integrate(x, (r, w) => {
    B += w * correction(c, strain, rate(shapes(t * r, e.length).rate, u)).torque;
  });
  cut.force[0]! += p.axial;
  cut.moment[0]! += p.torque;
  const equilibratedForce = cut.equilibratedForce.slice(),
    equilibratedMoment = cut.equilibratedMoment.slice();
  equilibratedForce[0]! -= action[0]!;
  equilibratedMoment[0]! -= action[3]!;
  const result = {
    ...cut,
    axialGreenStrain: p.a,
    wagnerTorque: p.torque,
    elasticDensity: cut.elasticDensity + p.energy,
    shearCenterTorque: cut.shearCenterTorque + p.torque,
    equilibratedForce,
    equilibratedMoment,
    equilibratedBimoment: B,
    equilibratedTorque: cut.equilibratedTorque - action[3]!,
  };
  if (
    ![
      B,
      p.a,
      p.torque,
      result.elasticDensity,
      result.shearCenterTorque,
      result.equilibratedTorque,
      ...equilibratedMoment,
      ...equilibratedForce,
      ...cut.force,
      ...cut.moment,
    ].every(Number.isFinite)
  )
    throw new RangeError('Nonfinite Wagner section');
  return result;
}
