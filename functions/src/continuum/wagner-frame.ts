// Restrained torsion with Wagner stretching for centered or eccentric,
// symmetric or asymmetric straight sections. The ordinary Vlasov operator
// already contains linear axial, bending, shear, Saint-Venant and warping
// stiffnesses. Integrate only the nonlinear increment to retain the exact
// linear limit.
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
import { profileSection } from './tapered-beam';
import { sectionResult } from './timoshenko';
import { shapes, torsion } from './warping-fpm';
import { sectorialShapes } from './warping-taper';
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

/** Straight member with restrained warping, optional eccentric, rotated or
 * asymmetric section properties, and nonlinear Wagner stretching. */
export interface WagnerBeamElement extends WarpingBeamElement {
  /** Integral of ((y - Sy)² + (z - Sz)²)² dA about the shear center S, in m⁶. */
  readonly polarFourthMoment: number;
  /** Optional centroidal third-order polar moments
   * [∫ (y - Cy)((y - Cy)² + (z - Cz)²) dA, ∫ (z - Cz)((y - Cy)² + (z - Cz)²) dA]
   * in member Y,Z axes, in m⁵. Defaults to [0, 0]. */
  readonly polarThirdMoment?: readonly number[];
  /** Optional sectorial-polar moment ∫ ω ((y - Sy)² + (z - Sz)²) dA in m⁶. Defaults to 0. */
  readonly wagnerSectorialMoment?: number;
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
  /** Per-member Wagner rigidities and exact linear strain-displacement rows. */
  readonly wagner: readonly Coefficients[];
}
interface Coefficients {
  readonly EA: number;
  /** E times the polar second moment about the shear center S: Iy + Iz + A |S - C|². */
  readonly EI: number;
  /** E times the polar fourth moment about S. */
  readonly EI4: number;
  /** E times ∫ (y - Cy) r_S² dA about S in member Y,Z axes. */
  readonly ERy: number;
  /** E times ∫ (z - Cz) r_S² dA about S in member Y,Z axes. */
  readonly ERz: number;
  /** E times ∫ ω r_S² dA (unit-amplitude sectorial mode at end A). */
  readonly ERw: number;
  readonly Cy: number;
  readonly Cz: number;
  readonly Sy: number;
  readonly Sz: number;
  readonly hasBendCoupling: boolean;
  /** Local and world linear strain-displacement rows for e0, kappa_y(t), kappa_z(t). */
  readonly b0: Float64Array;
  readonly by0: Float64Array;
  readonly by1: Float64Array;
  readonly bz0: Float64Array;
  readonly bz1: Float64Array;
  readonly g0: Float64Array;
  readonly gy0: Float64Array;
  readonly gy1: Float64Array;
  readonly gz0: Float64Array;
  readonly gz1: Float64Array;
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

const pair = (key: string, v: readonly number[] | undefined) =>
  v === undefined ? [0, 0] : readValue(key, v, { components: 2, rule: 'finite' });

function dot14(a: ArrayLike<number>, b: ArrayLike<number>) {
  let sum = 0;
  for (let i = 0; i < 14; i++) sum += a[i]! * b[i]!;
  return sum;
}

function extractStrainOps(e: Element, Cy: number, Cz: number) {
  const L = e.length;
  const sy = e.shearCenter[0]!;
  const sz = e.shearCenter[1]!;
  const b0 = new Float64Array(14);
  const by0 = new Float64Array(14);
  const by1 = new Float64Array(14);
  const bz0 = new Float64Array(14);
  const bz1 = new Float64Array(14);
  // Centroidal axial strain u_C' = ((uB - uA) + Cz (betaB - betaA) - Cy (gammaB - gammaA)) / L
  b0[0] = -1 / L;
  b0[7] = 1 / L;
  if (Cz !== 0) {
    b0[4] = -Cz / L;
    b0[11] = Cz / L;
  }
  if (Cy !== 0) {
    b0[5] = Cy / L;
    b0[12] = -Cy / L;
  }
  const zeroOrigin = [0, 0, 0];
  const idBasis = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let j = 0; j < 14; j++) {
    if (j === 6 || j === 13) continue;
    const u = new Float64Array(14);
    u[j] = 1;
    const v = [...u.slice(0, 6), ...u.slice(7, 13)];
    for (const base of [0, 6]) {
      v[base + 1]! -= sz * v[base + 3]!;
      v[base + 2]! += sy * v[base + 3]!;
      v[base + 3] = 0;
    }
    const r0 = e.profile
      ? profileSection(e.profile, 0, L, zeroOrigin, idBasis, v)
      : sectionResult(0, L, zeroOrigin, idBasis, v, e.rigiditiesPerLength, e.transverse);
    const r1 = e.profile
      ? profileSection(e.profile, 1, L, zeroOrigin, idBasis, v)
      : sectionResult(1, L, zeroOrigin, idBasis, v, e.rigiditiesPerLength, e.transverse);
    by0[j] = r0.curvature[1]!;
    by1[j] = r1.curvature[1]!;
    bz0[j] = r0.curvature[2]!;
    bz1[j] = r1.curvature[2]!;
  }
  const toWorld = (b: Float64Array) => {
    const g = new Float64Array(14);
    for (let i = 0; i < 14; i++) {
      let sum = 0;
      for (let k = 0; k < 14; k++) sum += e.transform[k]![i]! * b[k]!;
      g[i] = sum;
    }
    return g;
  };
  return {
    b0,
    by0,
    by1,
    bz0,
    bz1,
    g0: toWorld(b0),
    gy0: toWorld(by0),
    gy1: toWorld(by1),
    gz0: toWorld(bz0),
    gz1: toWorld(bz1),
  };
}

function initialize(options: WagnerFrameOptions) {
  fields('Wagner frame', options, ['nodes', 'elements', 'gravity', 'damping']);
  if (!Array.isArray(options.elements)) throw new RangeError('Expected Wagner frame members');
  const rawSpecs: {
    EA: number;
    EI: number;
    EI4: number;
    ERy: number;
    ERz: number;
    ERw: number;
    Cy: number;
    Cz: number;
    Sy: number;
    Sz: number;
  }[] = [];
  const elements = options.elements.map(
    ({
      polarFourthMoment,
      polarThirdMoment,
      wagnerSectorialMoment,
      ...beam
    }: WagnerBeamElement) => {
      const I4 = scalar('polarFourthMoment', polarFourthMoment);
      const area = scalar('area', beam.area);
      const young = scalar('young', beam.young);
      const iy = scalar('iy', beam.iy);
      const iz = scalar('iz', beam.iz);
      const iyz = beam.iyz === undefined ? 0 : scalar('iyz', beam.iyz, 'finite');
      const alpha =
        beam.elasticAngle === undefined ? 0 : scalar('elasticAngle', beam.elasticAngle, 'finite');
      const Cw = scalar('warpingConstant', beam.warpingConstant);
      const [Cy, Cz] = pair('elasticCenter', beam.elasticCenter) as [number, number];
      const [Sy, Sz] = pair('shearCenter', beam.shearCenter) as [number, number];
      const [Iy3, Iz3] = pair('polarThirdMoment', polarThirdMoment) as [number, number];
      const Rw =
        wagnerSectorialMoment === undefined
          ? 0
          : scalar('wagnerSectorialMoment', wagnerSectorialMoment, 'finite');

      // Rotate centroidal second moments from material axes (Y', Z') to member axes (Y, Z)
      const c = Math.cos(alpha);
      const s = Math.sin(alpha);
      const IyMem = c * c * iy + 2 * c * s * iyz + s * s * iz;
      const IzMem = s * s * iy - 2 * c * s * iyz + c * c * iz;
      const IyzMem = c * s * (iz - iy) + (c * c - s * s) * iyz;
      const det = IyMem * IzMem - IyzMem * IyzMem;
      if (!(det > 0)) throw new RangeError('bending inertia tensor must be positive definite');

      // Shear center offset relative to elastic center C
      const sy = Sy - Cy;
      const sz = Sz - Cz;
      const IpS = iy + iz + area * (sy * sy + sz * sz);

      // Third-order moments about shear center S in member axes
      const Ry = Iy3 - 2 * sy * IzMem - 2 * sz * IyzMem;
      const Rz = Iz3 - 2 * sz * IyMem - 2 * sy * IyzMem;

      // Exact Bessel / Cauchy-Schwarz lower bound for positive-semidefinite axial Green energy
      let minCw = Cw;
      if (beam.endWarping !== undefined && Rw !== 0) {
        const endScale =
          beam.endWarping.modeScale === undefined
            ? 1
            : scalar('warping modeScale', beam.endWarping.modeScale);
        const endYoung =
          beam.endWarping.young === undefined
            ? young
            : scalar('end warping young', beam.endWarping.young);
        const endCwNorm =
          ((endYoung / young) * scalar('end warpingConstant', beam.endWarping.warpingConstant)) /
          (endScale * endScale);
        minCw = Math.min(Cw, endCwNorm);
      }
      const qBend = (IyMem * Ry * Ry - 2 * IyzMem * Ry * Rz + IzMem * Rz * Rz) / det;
      const minI4 = (IpS * IpS) / area + qBend + (Rw * Rw) / minCw;
      if (I4 < (1 - 16 * Number.EPSILON) * minI4)
        throw new RangeError(
          'polarFourthMoment must satisfy the section Cauchy-Schwarz bound about the shear center'
        );

      rawSpecs.push({
        EA: scalar('axial rigidity', young * area),
        EI: scalar('polar rigidity', young * IpS),
        EI4: scalar('Wagner rigidity', young * I4),
        ERy: scalar('Wagner Y coupling', young * Ry, 'finite'),
        ERz: scalar('Wagner Z coupling', young * Rz, 'finite'),
        ERw: scalar('Wagner sectorial coupling', young * Rw, 'finite'),
        Cy,
        Cz,
        Sy,
        Sz,
      });
      return beam;
    }
  );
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
  if (m.elements.some((e) => e.coupled))
    throw new RangeError('Wagner members do not support fully coupled FPM rigidity matrices');

  const wagner: Coefficients[] = m.elements.map((e, idx) => {
    const spec = rawSpecs[idx]!;
    const ops = extractStrainOps(e, spec.Cy, spec.Cz);
    return {
      ...spec,
      hasBendCoupling: spec.ERy !== 0 || spec.ERz !== 0,
      ...ops,
    };
  });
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

// Five Gauss points integrate up to degree nine, covering (theta')^4 (degree 8)
// and bending/warping x (theta')^2 (degree 5) exactly.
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

// Integrate the axial Green strain a + zbar*ky - ybar*kz - omega*kw + r_S² k² / 2
// on the reference area, where a = e + e² / 2. Subtract the linear small-strain
// energy explicitly to avoid cancellation near zero deformation.
function correction(c: Coefficients, e: number, ky: number, kz: number, kw: number, k: number) {
  const stretch = 1 + e;
  if (!(stretch > 1e-12)) throw new InvalidDeformation('Collapsed or inverted Wagner member');
  const { EA, EI, EI4, ERy, ERz, ERw } = c;
  const a = e * (1 + 0.5 * e);
  const k2 = k * k;
  const q = ERz * ky - ERy * kz - ERw * kw;
  return {
    a,
    energy: 0.5 * EA * e ** 3 * (1 + 0.25 * e) + 0.5 * (EI * a + q) * k2 + 0.125 * EI4 * k2 * k2,
    axial: 0.5 * EA * e * e * (3 + e) + 0.5 * EI * stretch * k2,
    momentY: 0.5 * ERz * k2,
    momentZ: -0.5 * ERy * k2,
    bimoment: -0.5 * ERw * k2,
    torque: (EI * a + q + 0.5 * EI4 * k2) * k,
    ee: 3 * EA * a + 0.5 * EI * k2,
    ek: EI * stretch * k,
    kyk: ERz * k,
    kzk: -ERy * k,
    kwk: -ERw * k,
    kk: EI * a + q + 1.5 * EI4 * k2,
  };
}
function local(e: Element, u: Float64Array) {
  return product(
    e.transform,
    Float64Array.from(e.dofs, (i) => u[i]!)
  );
}
const torsionField = (N: readonly number[], u: Float64Array) =>
  torsion.reduce((v, i, j) => v + N[j]! * u[i]!, 0);

function integrateElement(e: Element, c: Coefficients, u: Float64Array, add?: SpatialAdd) {
  const L = e.length;
  const strain = dot14(c.b0, u);
  const action = new Float64Array(14);
  const { b0, by0, by1, bz0, bz1, g0, gy0, gy1, gz0, gz1, hasBendCoupling, ERw } = c;
  const hasWarpCoupling = ERw !== 0;
  let energy = 0;

  // Scratch vectors when assembling tangent
  const gk = add ? new Float64Array(14) : undefined;
  const gCross = add ? new Float64Array(14) : undefined;

  integrate(L, (t, w) => {
    const sAt = shapes(t, L);
    const D = sAt.rate;
    const B = e.sectorial
      ? sectorialShapes(e.sectorial, t, D, sAt.curvature).gradient
      : sAt.curvature;
    const k = torsionField(D, u);
    const kw = hasWarpCoupling ? torsionField(B, u) : 0;
    const t0 = 1 - t;
    let ky = 0;
    let kz = 0;
    if (hasBendCoupling) {
      for (let i = 0; i < 14; i++) {
        ky += (t0 * by0[i]! + t * by1[i]!) * u[i]!;
        kz += (t0 * bz0[i]! + t * bz1[i]!) * u[i]!;
      }
    }
    const {
      energy: psi,
      axial,
      momentY,
      momentZ,
      bimoment,
      torque,
      ee,
      ek,
      kyk,
      kzk,
      kwk,
      kk,
    } = correction(c, strain, ky, kz, kw, k);
    energy += w * psi;
    for (let i = 0; i < 14; i++) {
      let f = axial * b0[i]!;
      if (hasBendCoupling) {
        f += momentY * (t0 * by0[i]! + t * by1[i]!) + momentZ * (t0 * bz0[i]! + t * bz1[i]!);
      }
      if (f !== 0) action[i]! += w * f;
    }
    for (const [j, i] of torsion.entries()) {
      action[i]! += w * (D[j]! * torque + (hasWarpCoupling ? B[j]! * bimoment : 0));
    }
    if (!add) return;
    for (let j = 0; j < 14; j++) {
      let tk = 0;
      let tw = 0;
      for (const [m, idx] of torsion.entries()) {
        const entry = e.transform[idx]![j]!;
        tk += D[m]! * entry;
        if (hasWarpCoupling) tw += B[m]! * entry;
      }
      gk![j] = tk;
      let gc = ek * g0[j]!;
      if (hasBendCoupling) {
        gc += kyk * (t0 * gy0[j]! + t * gy1[j]!) + kzk * (t0 * gz0[j]! + t * gz1[j]!);
      }
      if (hasWarpCoupling) gc += kwk * tw;
      gCross![j] = gc;
    }
    for (const [i, a] of e.dofs.entries()) {
      const gi0 = g0[i]!;
      const gik = gk![i]!;
      const gic = gCross![i]!;
      if (!gi0 && !gik && !gic) continue;
      for (let j = 0; j <= i; j++) {
        const h = w * (ee * gi0 * g0[j]! + kk * gik * gk![j]! + gic * gk![j]! + gik * gCross![j]!);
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
  /** Green axial strain on the elastic-center line. */
  readonly axialGreenStrain: number;
  /** Axial-stretch, bending-coupled and finite-twist contribution to total torque in N m. */
  readonly wagnerTorque: number;
  /** Nonlinear Wagner bending moment increments [dMy, dMz] about the elastic center, N m. */
  readonly wagnerBendingMoment: readonly number[];
  /** Nonlinear Wagner bimoment increment from sectorial-polar coupling, N m². */
  readonly wagnerBimoment: number;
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
  const e = s.elements[index]!;
  const c = s.wagner[index]!;
  const u = local(e, s.displacement);
  const strain = dot14(c.b0, u);
  const { action } = integrateElement(e, c, u);
  const sAt = shapes(t, e.length);
  const BAt = e.sectorial
    ? sectorialShapes(e.sectorial, t, sAt.rate, sAt.curvature).gradient
    : sAt.curvature;
  const kw = c.ERw !== 0 ? torsionField(BAt, u) : 0;
  const p = correction(c, strain, cut.curvature[1]!, cut.curvature[2]!, kw, cut.curvature[0]!);
  const modeScale = e.sectorial ? 1 - t + t * e.sectorial.scale : 1;
  const modeGrad = e.sectorial?.gradient ?? 0;
  const wagnerTorque = p.torque + p.bimoment * modeGrad;
  const wagnerBimoment = p.bimoment * modeScale;

  // Equilibrate B' = T_section - T from the element's weak end actions about shear center S.
  const x = t * e.length;
  const leftNl = action[3]! + c.Sz * action[1]! - c.Sy * action[2]!;
  let B = cut.equilibratedBimoment - action[6]! + x * leftNl;
  integrate(x, (r, w) => {
    const y = t * r;
    const syAt = shapes(y, e.length);
    const y0 = 1 - y;
    let kyY = 0;
    let kzY = 0;
    if (c.hasBendCoupling) {
      for (let i = 0; i < 14; i++) {
        kyY += (y0 * c.by0[i]! + y * c.by1[i]!) * u[i]!;
        kzY += (y0 * c.bz0[i]! + y * c.bz1[i]!) * u[i]!;
      }
    }
    const By = e.sectorial
      ? sectorialShapes(e.sectorial, y, syAt.rate, syAt.curvature).gradient
      : syAt.curvature;
    const kwY = c.ERw !== 0 ? torsionField(By, u) : 0;
    const py = correction(c, strain, kyY, kzY, kwY, torsionField(syAt.rate, u));
    B += w * (py.torque + py.bimoment * modeGrad);
  });

  cut.force[0]! += p.axial;
  cut.moment[0]! += wagnerTorque;
  cut.moment[1]! += p.momentY + c.Cz * p.axial;
  cut.moment[2]! += p.momentZ - c.Cy * p.axial;
  const equilibratedForce = [
    cut.equilibratedForce[0]! - action[0]!,
    cut.equilibratedForce[1]! - action[1]!,
    cut.equilibratedForce[2]! - action[2]!,
  ];
  const equilibratedMoment = [
    cut.equilibratedMoment[0]! - action[3]!,
    cut.equilibratedMoment[1]! - action[4]! - x * action[2]!,
    cut.equilibratedMoment[2]! - action[5]! + x * action[1]!,
  ];
  const result = {
    ...cut,
    bimoment: cut.bimoment + wagnerBimoment,
    axialGreenStrain: p.a,
    wagnerTorque,
    wagnerBendingMoment: [p.momentY, p.momentZ],
    wagnerBimoment,
    elasticDensity: cut.elasticDensity + p.energy,
    shearCenterTorque: cut.shearCenterTorque + wagnerTorque,
    equilibratedForce,
    equilibratedMoment,
    equilibratedBimoment: B,
    equilibratedTorque: cut.equilibratedTorque - leftNl,
  };
  if (
    ![
      B,
      p.a,
      wagnerTorque,
      wagnerBimoment,
      p.momentY,
      p.momentZ,
      result.bimoment,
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
