/** Offset six-axis bushings between spatial beam nodes. */
import {
  quaternionMultiply,
  quaternionRotate,
  quaternionConjugate,
} from '@danielsimonjr/mathts-functions';
import { rotationVector } from '../multibody/spherical';
import { readValue } from '../world/validate';
import { fields, finite, vector } from './common';
import { InvalidDeformation } from './nonlinear';
import { beamDifferential, type Vector, type Jet } from './beam-differential';
import { rigidityMatrix } from './cosserat-matrix';
import { rotationJacobian, validateSpatial } from './spatial-system';
import type { SpatialAdd } from './spatial-linear';
import type { SpatialBeam, SparseSpatialBeam } from './spatial-beam';

type Model = SpatialBeam | SparseSpatialBeam;
type Matrix = readonly (readonly number[])[];
/** Translational XYZ then angular XYZ in the moving attachment axes of node B. */
export interface SpatialBeamBushing {
  /** Two distinct nodes, A and B, with independent spatial degrees of freedom. */
  readonly nodes: readonly number[];
  /** Common attachment position in the reference configuration, world m. */
  readonly position: readonly number[];
  /** Initial attachment frame, scalar-first unit quaternion. Defaults to identity. */
  readonly rotation?: readonly number[];
  /** Six nonnegative diagonal coefficients or a symmetric positive definite 6×6 matrix. */
  readonly stiffness: readonly number[] | Matrix;
  /** Six nonnegative dashpot coefficients or a symmetric positive definite 6×6 matrix. */
  readonly damping?: readonly number[] | Matrix;
  /** Force and couple applied to A at the unloaded pose (N and N m). */
  readonly preload?: readonly number[];
  /** Use virtual work by default. 'chrono-10' uses the separate native force arms
   * and the uncorrected rotation-vector torque. */
  readonly convention?: 'energy' | 'chrono-10';
}

/** Immutable local bushing law and its two attachment offsets. */
export interface BeamBushingData {
  readonly nodes: readonly [number, number];
  readonly position: readonly number[];
  readonly rotation: readonly number[];
  readonly offsetA: readonly number[];
  readonly offsetB: readonly number[];
  readonly stiffness: Matrix;
  readonly damping: Matrix;
  readonly preload: readonly number[];
  readonly convention: 'energy' | 'chrono-10';
  readonly angular: boolean;
  readonly damped: boolean;
}

/** Positive loads are applied to the nodes. World moments are about each node. */
export interface SpatialBeamBushingResult {
  readonly pointA: number[];
  readonly pointB: number[];
  /** A minus B, with the principal relative rotation, in B attachment axes. */
  readonly deformation: number[];
  /** Local rate of separation and relative spin. */
  readonly rate: number[];
  /** Restoring force and couple on the B side, in moving attachment axes.
   * World moments below also include the force arms. */
  readonly localForce: number[];
  readonly localTorque: number[];
  readonly forceOnA: number[];
  readonly forceOnB: number[];
  readonly momentOnA: number[];
  readonly momentOnB: number[];
  /** Stored energy relative to the reference, including preload potential.
   * A diagnostic only in the nonconservative Chrono convention. */
  readonly energy: number;
  /** Actual mechanical power lost to the dashpots (W). May have either sign
   * with the native force arms. */
  readonly dampingPower: number;
}

const xyz = [0, 1, 2],
  zero = [0, 0, 0, 0, 0, 0];
const six = (label: string, x: unknown) => readValue(label, x, { components: 6, rule: 'finite' });
function coefficients(label: string, x: unknown) {
  let matrix: number[][];
  if (Array.isArray(x) && Array.isArray(x[0])) matrix = rigidityMatrix(x, label);
  else {
    const diag = readValue(label, x, { components: 6, rule: 'nonNegative' });
    matrix = diag.map((v, i) => diag.map((_, j) => (i === j ? v : 0)));
  }
  return Object.freeze(matrix.map((r) => Object.freeze(r)));
}

export function bushingInput(rest: Float64Array, inputs: readonly SpatialBeamBushing[]) {
  if (!Array.isArray(inputs)) throw new TypeError('Expected beam bushings');
  return Object.freeze(
    Array.from(inputs, (b: SpatialBeamBushing): BeamBushingData => {
      fields('beam bushing', b, [
        'nodes',
        'position',
        'rotation',
        'stiffness',
        'damping',
        'preload',
        'convention',
      ]);
      if (
        !Array.isArray(b.nodes) ||
        b.nodes.length !== 2 ||
        b.nodes[0] === b.nodes[1] ||
        !Array.from(b.nodes).every((i) => Number.isSafeInteger(i) && i >= 0 && i < rest.length / 3)
      )
        throw new RangeError('Expected two distinct beam bushing nodes');
      const a = b.nodes[0]!,
        other = b.nodes[1]!;
      const position = Object.freeze(vector('bushing position', b.position));
      const rotation = Object.freeze(
        b.rotation === undefined
          ? [1, 0, 0, 0]
          : readValue('bushing rotation', b.rotation, { components: 4, rule: 'finite' })
      );
      if (Math.abs(Math.hypot(...rotation) - 1) > 1e-12)
        throw new RangeError('Expected a unit bushing quaternion');
      const convention = b.convention === undefined ? 'energy' : b.convention;
      if (convention !== 'energy' && convention !== 'chrono-10')
        throw new RangeError('Invalid bushing convention');
      const stiffness = coefficients('bushing stiffness', b.stiffness);
      const damping = coefficients('bushing damping', b.damping === undefined ? zero : b.damping);
      const preload = Object.freeze(
        six('bushing preload', b.preload === undefined ? zero : b.preload)
      );
      const angular =
        stiffness.slice(3).some((r) => r.some(Boolean)) || preload.slice(3).some(Boolean);
      const damped = damping.some((r) => r.some(Boolean));
      if (!damped && !stiffness.some((r) => r.some(Boolean)) && !preload.some(Boolean))
        throw new RangeError('Expected a nonzero bushing law');
      const offset = (node: number) =>
        Object.freeze(
          vector(
            'bushing offset',
            position.map((x, j) => x - rest[3 * node + j]!)
          )
        );
      return Object.freeze({
        nodes: Object.freeze([a, other] as const),
        position,
        rotation,
        offsetA: offset(a),
        offsetB: offset(other),
        stiffness,
        damping,
        preload,
        convention,
        angular,
        damped,
      });
    })
  );
}

// Differentiate the actual nodal wrench in left rotation coordinates.
// The first 12 directions are displacements and rotations, the next 12
// are independent linear and angular velocities, in A then B order.
const D = beamDifferential(24, false, true);
const { variable, linear, combine, scale, cross, dot, values } = D;
function constant(a: readonly number[]) {
  return a.map((x) => variable(x));
}
function delta(a: Vector, b: Vector) {
  return combine(a, b, -1);
}
function matrix(A: Matrix, x: Vector) {
  return A.map((row) => row.reduce((v, a, i) => (a ? linear(v, x[i]!, a) : v), variable(0)));
}
function contract(a: Vector, b: Vector) {
  return a.reduce((s, r, i) => s + r[0]! * b[i]![0]!, 0);
}
function rotate(q: number[], a: readonly number[], theta: Vector) {
  const v = constant(quaternionRotate(q, Array.from(a)));
  return combine(v, cross(theta, v));
}

// Conjugate to the relative spin, the gradient of the angular potential is
// J_left(phi)^(-T) m = m + phi × m / 2 + c phi × (phi × m).
function conjugate(phi: Vector, m: Vector) {
  const sq = dot(phi, phi),
    x = sq[0]!;
  let c: Jet;
  if (x < 0.01) {
    const a = 1 / 720,
      b = 1 / 30240,
      d = 1 / 1209600,
      e = 1 / 47900160;
    c = D.unary(
      sq,
      1 / 12 + x * (a + x * (b + x * (d + x * e))),
      a + x * (2 * b + x * (3 * d + x * 4 * e)),
      0
    );
  } else {
    const t = Math.sqrt(x),
      h = 0.5 * t;
    const value = (1 - h / Math.tan(h)) / x;
    c = D.unary(sq, value, ((h / Math.sin(h)) ** 2 - h / Math.tan(h)) / (2 * x * x) - value / x, 0);
  }
  const u = cross(phi, m);
  return combine(combine(m, u, 0.5), scale(cross(phi, u), c));
}

type Insert = (i: number, j: number, K: number, C: number) => void;
function evaluate(
  b: BeamBushingData,
  u: Float64Array,
  q: Float64Array,
  v?: Float64Array,
  internal?: Float64Array,
  insert?: Insert
): SpatialBeamBushingResult {
  D.reset();
  const [a, other] = b.nodes;
  const orientation = (node: number) => Array.from(q.subarray(4 * node, 4 * node + 4));
  const qa = orientation(a),
    qb = orientation(other);
  const frame = quaternionMultiply(qb, Array.from(b.rotation));
  const theta = (i: number) => xyz.map((j) => variable(0, i + j));
  const da = theta(3),
    db = theta(9);
  const axes = xyz.map((i) =>
    rotate(
      frame,
      xyz.map((j) => +(i === j)),
      db
    )
  );
  const local = (x: Vector) => axes.map((axis) => dot(axis, x));
  const world = (x: Vector) =>
    xyz.map((i) =>
      dot(
        axes.map((axis) => axis[i]!),
        x
      )
    );
  const ra = rotate(qa, b.offsetA, da),
    rb = rotate(qb, b.offsetB, db);
  const motion = (node: number, arm: Vector, rest: readonly number[], i: number) =>
    combine(
      xyz.map((j) => variable(u[3 * node + j]!, i + j)),
      delta(arm, constant(rest))
    );
  const ua = motion(a, ra, b.offsetA, 0),
    ub = motion(other, rb, b.offsetB, 6);
  const d = delta(ua, ub);
  const rel = quaternionMultiply(
    quaternionConjugate(frame),
    quaternionMultiply(qa, Array.from(b.rotation))
  );
  const r = rotationVector(rel);
  const phi = constant(r);
  if (b.angular) {
    if (Math.hypot(...r) >= Math.PI - 1e-8)
      throw new InvalidDeformation('Bushing relative rotation reached the principal half-turn');
    const J = rotationJacobian(r);
    // phi is measured in the moving frame B. Its variation is the inverse
    // SO(3) Jacobian applied to R_B^T (delta_theta_A - delta_theta_B).
    for (const i of xyz)
      for (const j of xyz) {
        const c = J[i]!.reduce((s, x, k) => s + x * axes[k]![j]![0]!, 0);
        phi[i]![4 + j] = c;
        phi[i]![10 + j] = -c;
      }
  }
  const strain = [...local(d), ...phi];
  const rate = (node: number, start: number, k: number) =>
    xyz.map((j) => variable(v?.[6 * node + start + j] ?? 0, 12 + k + start + j));
  const va = rate(a, 0, 0),
    wa = rate(a, 3, 0),
    vb = rate(other, 0, 6),
    wb = rate(other, 3, 6);
  const spin = delta(wa, wb);
  // Compare both twists at point A. The relative translation rate then
  // vanishes exactly under a common rigid motion.
  const arm = combine(rb, d);
  const relative = delta(combine(va, cross(wa, ra)), combine(vb, cross(wb, arm)));
  const speed = [...local(relative), ...local(spin)];
  const spring = matrix(b.stiffness, strain);
  const elastic = delta(spring, constant(b.preload));
  const energy = 0.5 * contract(strain, spring) - contract(strain, constant(b.preload));
  const viscous = matrix(b.damping, speed);
  const native = b.convention === 'chrono-10';
  const moment = elastic.slice(3);
  const torque = native || !b.angular ? moment : conjugate(phi, moment);
  const resistance = [...elastic.slice(0, 3), ...torque];
  const selected = internal ? (v ? viscous : resistance) : combine(resistance, viscous);
  const F = world(selected.slice(0, 3)),
    T = world(selected.slice(3));
  const ma = combine(T, cross(ra, F)),
    mb = combine(T, cross(native ? rb : arm, F));
  const actions = [...F, ...ma, ...scale(F, variable(-1)), ...scale(mb, variable(-1))];
  // Separate arms do not transfer the balancing couple d × F to B.
  const dampingPower =
    contract(viscous, speed) + (native ? contract(world(viscous.slice(0, 3)), cross(wb, d)) : 0);
  if (
    ![energy, dampingPower, ...values(actions), ...values(strain), ...values(speed)].every(
      Number.isFinite
    )
  )
    throw new InvalidDeformation('Non-finite bushing response');
  if (internal && insert) {
    const index = (i: number) => 6 * (i < 6 ? a : other) + (i % 6);
    for (const [i, row] of actions.entries()) {
      internal[index(i)]! += row[0]!;
      for (let j = 0; j < 12; j++) {
        const K = row[1 + j]!,
          C = row[13 + j]!;
        if (K !== 0 || C !== 0) insert(index(i), index(j), K, C);
      }
    }
  }
  return {
    pointA: values(ua).map((x, i) => x + b.position[i]!),
    pointB: values(ub).map((x, i) => x + b.position[i]!),
    deformation: values(strain),
    rate: values(speed),
    localForce: values(selected.slice(0, 3)),
    localTorque: values(selected.slice(3)),
    forceOnA: values(F).map((x) => -x),
    forceOnB: values(F),
    momentOnA: values(ma).map((x) => -x),
    momentOnB: values(mb),
    energy,
    dampingPower,
  };
}

/** Read total elastic and viscous bushing loads at a state without advancing it. */
export function spatialBeamBushingForces(
  s: Model,
  u = s.displacement,
  q = s.rotation,
  v = s.velocity
): SpatialBeamBushingResult[] {
  validateSpatial(s, u, q);
  if (v.length !== s.mass.length) throw new RangeError('Invalid bushing velocity size');
  finite(v);
  return (s.bushings ?? []).map((b) => evaluate(b, u, q, v));
}

export function elasticBushings(
  s: Model,
  u: Float64Array,
  q: Float64Array,
  internal: Float64Array,
  add: SpatialAdd
) {
  return s.bushings!.map((b) => evaluate(b, u, q, undefined, internal, add));
}

export function viscousBushings(
  s: Model,
  u: Float64Array,
  q: Float64Array,
  v: Float64Array,
  internal: Float64Array,
  insert: Insert
) {
  let power = 0;
  for (const b of s.bushings!)
    if (b.damped) power += evaluate(b, u, q, v, internal, insert).dampingPower;
  return power;
}
