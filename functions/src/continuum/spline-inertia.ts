import {
  quaternionMultiply,
  quaternionRotate,
  type CsrMatrix,
} from '@danielsimonjr/mathts-functions';
import { rotationJacobian, validateSpatial, type SpatialLaw } from './spatial-system';
import { denseTangent, sparseTangent, type SpatialAdd } from './spatial-linear';
import { profileLump, type BeamProfile } from './tapered-beam';
import {
  differential,
  splineFrame,
  type SplineWorkspace,
  type Differential,
} from './spline-rotation';
import type { SplineShape, SplineSpan } from './spline-geometry';
import type { SparseSpatialBeam, SpatialBeam } from './spatial-beam';
import type { Vector } from './beam-differential';
import { cross } from './ancf-beam-kinematics';
import { inner } from './shell-distance';
import { finite, vector } from './common';
import { visitMatrixInertia, type MatrixPoint } from './spatial-fpm';

type Model = SpatialBeam | SparseSpatialBeam;
type V = number[];
type M = V[];
const unit = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const xyz = [0, 1, 2];
const zero = [0, 0, 0];
const scale = (x: V, h: number) => [x[0]! * h, x[1]! * h, x[2]! * h];
const add = (x: V, y: V, h = 1) => [x[0]! + h * y[0]!, x[1]! + h * y[1]!, x[2]! + h * y[2]!];
const mv = (A: M, x: V) => A.map((r) => inner(r, x));
const triple = (a: Float64Array, i: number) => Array.from(a.subarray(i, i + 3));
const quat = (a: Float64Array, i: number) => Array.from(a.subarray(4 * i, 4 * i + 4));

/** Mass, centroid offset and centroidal inertia in the reference axes. */
interface Inertia {
  mass: number;
  offset: V;
  tensor: M;
}
export interface DistributedInertia extends Inertia {
  stations: SplineShape[];
}
export interface LumpedInertia extends Inertia {
  node: number;
}

// Transport a symmetric Cartesian tensor through a rotation given by
// its three columns, without choosing principal axes.
function transform(A: M, axes: M) {
  const rows = xyz.map((i) => axes.map((v) => v[i]!));
  return rows.map((r) => {
    const v = mv(A, r);
    return rows.map((c) => inner(c, v));
  });
}

export function lineInertia(
  axes: M,
  density: number,
  area: number,
  iy: number,
  iz: number,
  profile?: BeamProfile
): Inertia {
  const a = profile
    ? profileLump(profile, 2, 0, true)
    : [density * area, density * iy, density * iz, 0];
  const y = a[1]!,
    z = a[2]!,
    h = a[3]!;
  const c = profile?.start.massCenter ?? [0, 0];
  const offset = add(scale(axes[1]!, c[0]!), axes[2]!, c[1]!);
  const tensor = transform(
    [
      [y + z, 0, 0],
      [0, y, h],
      [0, h, z],
    ],
    axes
  );
  return { mass: a[0]!, tensor, offset };
}

// Parallel-axis contribution per unit mass.
const shift = (c: V, i: number, j: number) =>
  i === j ? c[(i + 1) % 3]! ** 2 + c[(i + 2) % 3]! ** 2 : -c[i]! * c[j]!;

/** Assemble a row-lumped reference representation for diagnostics and
 * for the independent nodal solver on purely lumped nets. */
export function lumpSpline(
  nodes: readonly number[],
  s: SplineSpan,
  line: Inertia,
  shares: V,
  mass: Float64Array,
  products: Float64Array,
  first: Float64Array | undefined
) {
  for (const [j, i] of nodes.entries()) {
    const q = s.rotations[j]!,
      w = shares[j]!;
    const J = transform(
      line.tensor,
      unit.map((x) => quaternionRotate(q, x))
    );
    const c = quaternionRotate(q, line.offset);
    for (const k of xyz) {
      const l = (k + 1) % 3;
      mass[6 * i + k]! += w * line.mass;
      if (first) first[3 * i + k]! += w * line.mass * c[k]!;
      mass[6 * i + 3 + k]! += w * (J[k]![k]! + line.mass * shift(c, k, k));
      products[3 * i + k]! += w * (J[k]![l]! + line.mass * shift(c, k, l));
    }
  }
}

/** Capture only the nodal masses and ordinary members in a mixed model. */
export function nodalInertias(mass: Float64Array, products?: Float64Array, first?: Float64Array) {
  const points: LumpedInertia[] = [];
  for (let i = 0; i < mass.length / 6; i++) {
    const m = mass[6 * i]!;
    if (!m && !mass.subarray(6 * i + 3, 6 * i + 6).some(Boolean)) continue;
    const c = m && first ? triple(first, 3 * i).map((x) => x / m) : [0, 0, 0];
    const tensor = xyz.map((a) =>
      xyz.map((b) => {
        const k =
          a === b ? mass[6 * i + 3 + a]! : (products?.[3 * i + ((a + 1) % 3 === b ? a : b)] ?? 0);
        return k - m * shift(c, a, b);
      })
    );
    points.push({ mass: m, node: i, offset: c, tensor });
  }
  return points;
}

// Twice the vector part of a * conjugate(b).
function spin(a: V, b: V) {
  return xyz.map((k) => {
    const i = ((k + 1) % 3) + 1,
      j = ((k + 2) % 3) + 1;
    return 2 * (a[k + 1]! * b[0]! - a[0]! * b[k + 1]! - a[i]! * b[j]! + a[j]! * b[i]!);
  });
}

interface Point extends Inertia {
  /** Full derivatives for chord-dependent velocity fields. */
  variation?: MatrixPoint['variation'];
  tensorSpin?: M;
  /** World indices, centroid velocity columns and angular velocity columns. */
  dofs: number[];
  B: M;
  J: M;
  /** Directional derivatives of angular velocity columns under unit
   * left rotation of an active control. */
  derivative?: (i: number, j: number) => V;
}

// J_i = 2 vec(∂ᵢq q*). For a second spatial increment at the same
// control, the exponential composition adds half the Lie bracket to
// the symmetric Hessian in the local chart.
export function spinMap(D: Differential, data: Vector, differentiate: boolean) {
  const q = D.values(data);
  const grad = Array.from({ length: D.offset - 1 }, (_, j) => data.map((x) => x[j + 1]!));
  const cols = grad.map((x) => spin(x, q));
  function derivative(i: number, j: number) {
    const a = Math.max(i, j),
      b = Math.min(i, j);
    const index = D.offset + (a * (a + 1)) / 2 + b;
    const h = data.map((x) => x[index]!);
    const base = add(spin(h, q), spin(grad[i]!, grad[j]!));
    const k = i - (i % 3);
    if (i === j || k !== j - (j % 3)) return base;
    return add(base, cols[k + 3 - (i % 3) - (j % 3)]!, (i + 1) % 3 === j % 3 ? 0.5 : -0.5);
  }
  return { q, cols, ...(differentiate && { derivative }) };
}

function point(
  line: Inertia,
  nodes: readonly number[],
  N: number[],
  weight: number,
  q: V,
  columns: M,
  derivative?: Point['derivative']
): Point {
  const c = quaternionRotate(q, line.offset);
  const tensor = transform(
    line.tensor,
    unit.map((x) => quaternionRotate(q, x))
  ).map((row) => scale(row, weight));
  const B: M = [],
    J: M = [],
    dofs: number[] = [];
  for (const [a, node] of nodes.entries()) {
    for (const k of xyz) {
      B.push(scale(unit[k]!, N[a]!));
      J.push(zero);
      dofs.push(6 * node + k);
    }
    for (const k of xyz) {
      const v = columns[3 * a + k]!;
      B.push(cross(v, c));
      J.push(v);
      dofs.push(6 * node + 3 + k);
    }
  }
  return {
    mass: line.mass * weight,
    tensor,
    offset: c,
    B,
    J,
    dofs,
    ...(derivative && { derivative }),
  };
}

function eachPoint(
  s: Model,
  r: Float64Array,
  work: SplineWorkspace,
  differentiate: boolean,
  visit: (p: Point) => void,
  displacement = s.displacement
) {
  const lumps =
    s.lumpedRemainder ?? nodalInertias(s.mass, s.rotaryProducts, s.eccentric?.firstMoments);
  for (const v of lumps) visit(point(v, [v.node], [1], 1, quat(r, v.node), unit));
  for (const member of s.elements) {
    if (member.dynamics?.consistent) {
      visitMatrixInertia(member, displacement, r, differentiate, visit);
      continue;
    }
    const span = member.spline;
    const line = span?.consistent;
    if (!span || !line) continue;
    const ids = member.nodes;
    const D = differential(work, 3 * ids.length * (differentiate ? 1 : -1));
    const rotations = ids.map((node, j) => quaternionMultiply(quat(r, node), span.rotations[j]!));
    const { frame } = splineFrame(D, span, member.axes, rotations, 'rotations');
    const mark = D.mark();
    for (const station of line.stations) {
      D.reset(mark);
      const { q, cols, derivative } = spinMap(D, frame(station).q, differentiate);
      visit(point(line, ids, station.basis, station.weight, q, cols, derivative));
    }
  }
}

function momentum(p: Point, v: Float64Array) {
  let linear = zero,
    omega = zero;
  for (const [i, k] of p.dofs.entries()) {
    linear = add(linear, p.B[i]!, v[k]!);
    omega = add(omega, p.J[i]!, v[k]!);
  }
  return { linear: scale(linear, p.mass), spin: mv(p.tensor, omega), omega };
}

export function beamKinetic(s: Model, q: Float64Array, u = s.displacement) {
  let energy = 0;
  eachPoint(
    s,
    q,
    new Map(),
    false,
    (p) => {
      const a = momentum(p, s.velocity);
      for (const [i, k] of p.dofs.entries())
        energy += s.velocity[k]! * (inner(a.linear, p.B[i]!) + inner(a.spin, p.J[i]!));
    },
    u
  );
  return 0.5 * energy;
}

/** Instantaneous assembled mass and conjugate momenta in world axes.
 * The gravity vector is the generalized load for the requested acceleration. */
export interface SpatialBeamMass<T> {
  matrix: T;
  momentum: Float64Array;
  gravity: Float64Array;
  kinetic: number;
}
/** Assemble the current inertia operator in world axes. The optional
 * gravity argument is a diagnostic acceleration and defaults to zero. */
export function spatialBeamMass(
  s: SpatialBeam,
  gravity?: readonly number[]
): SpatialBeamMass<number[][]>;
export function spatialBeamMass(
  s: SparseSpatialBeam,
  gravity?: readonly number[]
): SpatialBeamMass<CsrMatrix>;
export function spatialBeamMass(
  s: Model,
  gravity?: readonly number[]
): SpatialBeamMass<number[][] | CsrMatrix>;
export function spatialBeamMass(s: Model, gravity?: readonly number[]) {
  validateSpatial(s, s.displacement, s.rotation);
  finite(s.velocity);
  const g = vector('gravity', gravity === undefined ? [0, 0, 0] : gravity);
  const matrix = (s.type === 'spatial-beam' ? denseTangent : sparseTangent)(s.mass.length);
  const P = new Float64Array(s.mass.length),
    G = new Float64Array(s.mass.length);
  eachPoint(s, s.rotation, new Map(), false, (p) => {
    const a = momentum(p, s.velocity);
    for (const [i, k] of p.dofs.entries()) {
      P[k]! += inner(a.linear, p.B[i]!) + inner(a.spin, p.J[i]!);
      G[k]! += p.mass * inner(g, p.B[i]!);
      const J = mv(p.tensor, p.J[i]!);
      for (let j = 0; j <= i; j++) {
        const v = p.mass * inner(p.B[i]!, p.B[j]!) + inner(J, p.J[j]!);
        matrix.add(k, p.dofs[j]!, v);
        if (i !== j) matrix.add(p.dofs[j]!, k, v);
      }
    }
  });
  const kinetic = 0.5 * P.reduce((x, y, i) => x + y * s.velocity[i]!, 0);
  if (!Number.isFinite(kinetic)) throw new RangeError('Non-finite spatial beam kinetic energy');
  return { matrix: matrix.finish(), momentum: finite(P), gravity: finite(G), kinetic };
}

// The material point evolves by world linear momentum at its center
// of mass and world spin about that center. Pull both residuals back
// through the same velocity columns used to form the kinetic energy.
function project(
  p: Point,
  motion: Float64Array,
  prior: History[number] | undefined,
  h: number,
  damping: number,
  g: V,
  jacobians: M[],
  residual: Float64Array,
  insert: SpatialAdd
) {
  const factor = h ? (1 / h + damping) / h : 0;
  const a = momentum(p, motion);
  let F = scale(g, -p.mass),
    T = zero;
  if (prior) {
    F = add(add(F, a.linear, factor), prior.linear, -1 / h);
    T = add(scale(a.spin, factor), prior.spin, -1 / h);
  }
  for (const [i, k] of p.dofs.entries()) residual[k]! += inner(p.B[i]!, F) + inner(p.J[i]!, T);
  if (p.variation) {
    // Both the linear and angular velocity maps now depend on all end
    // coordinates. Differentiate the velocity, the rotating tensor and
    // the projection of the residual through the moving material point.
    for (const [j, b] of p.dofs.entries()) {
      let dv = zero,
        dw = zero;
      for (const [i, k] of p.dofs.entries()) {
        const { dB, dJ } = p.variation(i, j);
        insert(k, b, inner(dB, F) + inner(dJ, T));
        if (h) {
          dv = add(dv, dB, motion[k]!);
          dw = add(dw, dJ, motion[k]!);
        }
      }
      if (!h) continue;
      if (j % 6 < 3) {
        dv = add(dv, p.B[j]!);
        dw = add(dw, p.J[j]!);
      } else {
        const jac = jacobians[Math.floor(b / 6)]!;
        for (const k of xyz) {
          const i = j - (j % 3) + k;
          dv = add(dv, p.B[i]!, jac[k]![j % 3]!);
          dw = add(dw, p.J[i]!, jac[k]![j % 3]!);
        }
      }
      const theta = p.tensorSpin?.[j] ?? p.J[j]!,
        dF = scale(dv, factor * p.mass);
      const dT = scale(
        add(cross(theta, a.spin), mv(p.tensor, add(dw, cross(theta, a.omega), -1))),
        factor
      );
      for (const [i, k] of p.dofs.entries()) insert(k, b, inner(p.B[i]!, dF) + inner(p.J[i]!, dT));
    }
    return;
  }
  const rotations = p.dofs.map((_, j) => j).filter((j) => j % 6 >= 3);
  for (const [j, b] of p.dofs.entries()) {
    if (j % 6 < 3) {
      if (h)
        for (const [i, k] of p.dofs.entries())
          insert(k, b, factor * p.mass * inner(p.B[i]!, p.B[j]!));
      continue;
    }
    const theta = p.J[j]!,
      dc = cross(theta, p.offset);
    const dJ: M = [],
      dB: M = [];
    let dw = zero;
    for (const i of rotations) {
      // Map a rotation slot 3,4,5,9,... to compact indices 0,1,2,3,...
      const change =
        p.derivative?.(i - 3 * (Math.floor(i / 6) + 1), j - 3 * (Math.floor(j / 6) + 1)) ?? zero;
      dJ[i] = change;
      dB[i] = add(cross(change, p.offset), cross(p.J[i]!, dc));
      if (h) dw = add(dw, change, motion[p.dofs[i]!]!);
    }
    let dF = zero,
      dT = zero;
    if (h) {
      const start = j - (j % 3);
      const A = jacobians[Math.floor(b / 6)]!;
      for (const k of xyz) dw = add(dw, p.J[start + k]!, A[k]![j % 3]!);
      dF = scale(add(cross(dw, p.offset), cross(a.omega, dc)), factor * p.mass);
      // Variation of world inertia R J Rᵀ applied to the current spin.
      dT = scale(
        add(cross(theta, a.spin), mv(p.tensor, add(dw, cross(theta, a.omega), -1))),
        factor
      );
    }
    for (const [i, k] of p.dofs.entries()) {
      const rotate = i % 6 >= 3 ? inner(dB[i]!, F) + inner(dJ[i]!, T) : 0;
      insert(k, b, rotate + inner(p.B[i]!, dF) + inner(p.J[i]!, dT));
    }
  }
}

// A two-stage implicit integrator must extrapolate the independent
// *station momenta*. Rotating and rescaling each nodal inertia instead
// would discard the off-diagonal blocks. This short-lived view shares
// only the trial arrays, never the caller's committed state.
const stageBase = Symbol('beam station momentum');
type History = Pick<ReturnType<typeof momentum>, 'linear' | 'spin'>[];
type Stage = Model & { [stageBase]?: History };
export function stageBeamMomenta(start: Model, trial: Model, ratio: number): Model {
  const scratch: SplineWorkspace = new Map();
  const history: History = [];
  eachPoint(start, start.rotation, scratch, false, (p) =>
    history.push(momentum(p, start.velocity))
  );
  let j = 0;
  eachPoint(trial, trial.rotation, scratch, false, (p) => {
    const a = history[j]!,
      b = momentum(p, trial.velocity);
    history[j++] = {
      linear: add(a.linear, add(b.linear, a.linear, -1), ratio),
      spin: add(a.spin, add(b.spin, a.spin, -1), ratio),
    };
  });
  const result: Stage = { ...trial, [stageBase]: history };
  return result;
}

export function beamInertiaLaw(
  s: Stage,
  work: SplineWorkspace
): NonNullable<SpatialLaw<unknown>['inertia']> {
  return (base, velocity, h, gravity, baseU = s.displacement) => {
    const history: History = s[stageBase] ?? [];
    if (h && !s[stageBase])
      eachPoint(s, base, work, false, (p) => history.push(momentum(p, velocity)), baseU);
    return (q, motion, residual, insert, u = s.displacement) => {
      if (!h && !gravity.some(Boolean)) return;
      let j = 0;
      const jacobians: M[] = [];
      if (h)
        for (let i = 3; i < motion.length; i += 6)
          jacobians.push(rotationJacobian(triple(motion, i)));
      eachPoint(
        s,
        q,
        work,
        true,
        (p) => {
          project(p, motion, history[j++], h, s.damping, gravity, jacobians, residual, insert);
        },
        u
      );
    };
  };
}
