import { viscousBushings } from './beam-bushing';
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { finite } from './common';
import {
  independentLaw,
  type CosseratDamping,
  type CosseratLaw,
  type CosseratMatrix,
} from './cosserat';
import { denseTangent, sparseTangent } from './spatial-linear';
import { rotationJacobian, validateSpatial, type SpatialLaw } from './spatial-system';
import { visitMidpoint } from './spatial-element';
import { fpmStations } from './beam-fpm-stations';
import { matrixRateRows } from './spatial-fpm';
import { visitSpline } from './spline-element';
import type { VisitSection } from './section-differential';
import type { SplineWorkspace } from './spline-rotation';
import type { SpatialBeam, SparseSpatialBeam } from './spatial-beam';
import { InvalidDeformation } from './nonlinear';

type Model = SpatialBeam | SparseSpatialBeam;
type V = number[];
type M = V[];
const all = [0, 1, 2, 3, 4, 5];
const dot = (a: V, b: V) => a.reduce((s, v, i) => s + v * b[i]!, 0);

/** Local viscous response per reference length. */
export interface CosseratDampingResponse {
  /** Strain and curvature rates. */
  readonly rate: number[];
  /** Viscous force and moment resultants in the section frame. */
  readonly stress: number[];
  /** Derivative of resultants with respect to the six rates. */
  readonly matrix: number[][];
  /** Constitutive rate dotted with stress in W/m. */
  readonly power: number;
}
export interface BeamDampingStation extends CosseratDampingResponse {
  /** Rate dual to the assembled wrench. Differs from the constitutive
   * rate for the optional nonobjective velocity-gradient rule. */
  readonly conjugateRate: number[];
  /** Signed mechanical power lost per metre, W/m. */
  readonly mechanicalPower: number;
  /** Compiled element index. */
  readonly element: number;
  /** Span coordinate and integration weight in metres. */
  readonly t: number;
  readonly weight: number;
}

/** The instantaneous damping operator in world coordinates, including
 * constrained controls. The mass-proportional term is separate. */
export interface SpatialBeamDamping<T> {
  /** Internal resistance. The physical force on the beam is its negative. */
  readonly internal: Float64Array;
  /** Derivative of internal resistance at fixed pose. */
  readonly velocityTangent: T;
  /** Derivative at fixed world rate, using left rotation increments. */
  readonly configurationTangent: T;
  /** Signed mechanical power lost, W. Can be negative with
   * the velocity-gradient rule or native bushing force arms. */
  readonly power: number;
  readonly stations: BeamDampingStation[];
}

function response(law: CosseratLaw, t: number, rate: V): CosseratDampingResponse {
  const { linear, beta } = law.damping!;
  // Rayleigh beta multiplies the virgin, local section stiffness. The
  // algorithmic plastic tangent and geometric terms play no role.
  const matrix = all.map((i) =>
    all.map((j) => {
      const a = law.rigidityMatrix?.[i]?.[j] ?? (i === j ? law.rigidity[i]! : 0);
      const C = law.endRigidityMatrix ? (1 - t) * a + t * law.endRigidityMatrix[i]![j]! : a;
      return beta * C + (i === j ? linear[i]! : 0);
    })
  );
  return sectionResponse(matrix, rate);
}

function sectionResponse(matrix: M, rate: V): CosseratDampingResponse {
  const stress = matrix.map((row) => dot(row, rate));
  const power = dot(rate, stress);
  if (!Number.isFinite(power) || !stress.every(Number.isFinite))
    throw new InvalidDeformation('Non-finite section damping');
  return { matrix, stress, power, rate };
}

/** Evaluate linear and stiffness-proportional material damping at a
 * single section with diagonal or coupled elastic rigidities. */
export function cosseratDampingResponse(
  rigidity: readonly number[] | CosseratMatrix,
  damping: CosseratDamping,
  rate: readonly number[]
): CosseratDampingResponse {
  const law = independentLaw(rigidity, { damping, momentRule: 'average' });
  if (!law.damping) throw new RangeError('Expected section damping');
  return response(law, 0, readValue('section rate', rate, { components: 6, rule: 'finite' }));
}

// B is the operator dual to the selected internal wrench transfer.
// Variational rows are the exact strain gradients. Their derivatives
// include the Lie-bracket correction for left spatial variations.
// For the averaged rule, e_dot = Rᵀ(v' - ω × r'), κ_dot = Rᵀ ω'.
// The section spin ω uses the same basis as the end moment transfer.
function rows(average: boolean, ...[D, shape, axes, strain, dr]: Parameters<VisitSection>) {
  if (!average) return strain.map((x) => D.actionsFromEnergy(x, 1));
  const zero = D.variable(0);
  return all.map((channel) => {
    const normal = axes[channel % 3]!;
    const lever = D.cross(dr, normal);
    const column = shape.gradient.flatMap((g, j) =>
      channel < 3
        ? [...D.scale(normal, D.variable(g)), ...D.scale(lever, D.variable(-shape.basis[j]!))]
        : [zero, zero, zero, ...D.scale(normal, D.variable(g))]
    );
    return {
      endActions: D.values(column),
      tangent: column.map((x) => Array.from(x.slice(1, D.offset))),
    };
  });
}

// The velocity-gradient convention omits section spin from the
// translational rates but retains its moment arm in the force transfer.
function gradientRows(B: ReturnType<typeof rows>) {
  const zero = B[0]!.endActions.map(() => 0);
  return B.map((r, k) =>
    k >= 3
      ? r
      : {
          endActions: r.endActions.map((v, i) => (i % 6 < 3 ? v : 0)),
          tangent: r.tangent.map((v, i) => (i % 6 < 3 ? v : zero)),
        }
  );
}

// For Q = Bᵀ D A v, assemble Q_v = Bᵀ D A and the two terms of
// Q_q = (∂B)ᵀ σ + Bᵀ D (∂A) v at fixed world velocities. A=B by default.
function assemble(
  s: Model,
  u: Float64Array,
  q: Float64Array,
  v: Float64Array,
  work: SplineWorkspace,
  internal: Float64Array,
  insert: (row: number, column: number, K: number, C: number) => void,
  stations?: BeamDampingStation[]
) {
  let power = 0;
  for (const [element, member] of s.elements.entries()) {
    const law = member.cosserat;
    if (!law?.damping && !member.dynamics?.factors) continue;
    const ids = member.nodes.flatMap((node) => all.map((k) => 6 * node + k));
    const local = ids.map((i) => v[i]!);
    const assembleStation = (
      w: number,
      t: number,
      B: ReturnType<typeof rows>,
      A: ReturnType<typeof rows>,
      material?: M
    ) => {
      const rate = A.map((r) => dot(r.endActions, local));
      const station = material ? sectionResponse(material, rate) : response(law!, t, rate);
      const conjugateRate = A === B ? station.rate : B.map((r) => dot(r.endActions, local));
      const mechanicalPower = dot(conjugateRate, station.stress);
      stations?.push({
        ...station,
        conjugateRate: [...conjugateRate],
        mechanicalPower,
        element,
        t,
        weight: w,
      });
      power += w * mechanicalPower;
      const { matrix, stress } = station;
      const DB = matrix.map((row) =>
        ids.map((_, j) => row.reduce((x, y, k) => x + y * B[k]!.endActions[j]!, 0))
      );
      const rateGradient = A.map((r) =>
        ids.map((_, j) => local.reduce((x, y, i) => x + y * r.tangent[i]![j]!, 0))
      );
      for (const [i, row] of ids.entries()) {
        for (const k of all) internal[row]! += w * B[k]!.endActions[i]! * stress[k]!;
        for (const [j, col] of ids.entries()) {
          let K = 0,
            C = 0;
          for (const k of all) {
            const r = B[k]!;
            K += r.tangent[i]![j]! * stress[k]! + DB[k]![i]! * rateGradient[k]![j]!;
            C += DB[k]![i]! * A[k]!.endActions[j]!;
          }
          insert(row, col, w * K, w * C);
        }
      }
    };
    if (member.dynamics?.factors) {
      const rateRows = matrixRateRows(member, u, q);
      for (const p of fpmStations(member)) {
        const B = rateRows(p.strain);
        assembleStation(p.weight, p.t, B, B, p.damping!);
      }
      continue;
    }
    const visit: VisitSection = (...data) => {
      const { weight: w, t } = data[1];
      const B = rows(law!.momentRule === 'average', ...data);
      const A = law!.damping!.rateRule === 'velocity-gradient' ? gradientRows(B) : B;
      assembleStation(w, t, B, A);
    };
    if (member.spline) visitSpline(member, u, q, work, visit);
    else visitMidpoint(member, u, q, visit);
  }
  if (s.bushings?.length) power += viscousBushings(s, u, q, v, internal, insert);
  if (!Number.isFinite(power)) throw new InvalidDeformation('Non-finite beam damping power');
  return power;
}

export function beamDampingLaw(
  s: Model,
  work: SplineWorkspace
): NonNullable<SpatialLaw<unknown>['materialDamping']> {
  return (u, q, motion, h, internal, add) => {
    const jac: M[] = [];
    for (let k = 3; k < motion.length; k += 6)
      jac.push(rotationJacobian(Array.from(motion.subarray(k, k + 3))));
    const v = motion.map((x) => x / h);
    // At the end of the backward Euler or diagonal RK stage the angular
    // velocity is the logarithm of a relative rotation divided by h.
    assemble(s, u, q, v, work, internal, (i, j, K, C) => {
      if (j % 6 < 3) add(i, j, K + C / h);
      else {
        add(i, j, K);
        const a = j % 3;
        const derivative = jac[Math.floor(j / 6)]![a]!;
        for (let b = 0; b < 3; b++) add(i, j - a + b, (C / h) * derivative[b]!);
      }
    });
  };
}

/** Inspect material damping at the current or supplied state without
 * changing the beam. Includes section and bushing dashpots. */
export function spatialBeamDamping(
  s: SpatialBeam,
  displacement?: Float64Array,
  rotation?: Float64Array,
  velocity?: Float64Array
): SpatialBeamDamping<number[][]>;
export function spatialBeamDamping(
  s: SparseSpatialBeam,
  displacement?: Float64Array,
  rotation?: Float64Array,
  velocity?: Float64Array
): SpatialBeamDamping<CsrMatrix>;
export function spatialBeamDamping(
  s: Model,
  displacement?: Float64Array,
  rotation?: Float64Array,
  velocity?: Float64Array
): SpatialBeamDamping<number[][] | CsrMatrix>;
export function spatialBeamDamping(
  s: Model,
  displacement = s.displacement,
  rotation = s.rotation,
  velocity = s.velocity
) {
  validateSpatial(s, displacement, rotation);
  if (velocity.length !== s.mass.length) throw new RangeError('Invalid spatial velocity size');
  finite(velocity);
  const tangent = s.type === 'spatial-beam' ? denseTangent : sparseTangent;
  const K = tangent(s.mass.length),
    C = tangent(s.mass.length);
  const internal = new Float64Array(s.mass.length);
  const stations: BeamDampingStation[] = [];
  const power = assemble(
    s,
    displacement,
    rotation,
    velocity,
    new Map(),
    internal,
    (i, j, x, y) => {
      K.add(i, j, x);
      C.add(i, j, y);
    },
    stations
  );
  return {
    internal: finite(internal),
    velocityTangent: C.finish(),
    configurationTangent: K.finish(),
    power,
    stations,
  };
}
