/** Coordinate kinematics and the one-dimensional motor and stop complementarity solve. */
import {
  quaternionConjugate,
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import { add, AXES, cross, dot, length, scale, unit } from '../collision/vector';
import { tangents } from '../dynamics/solver';
import { twist, unwrap } from '../joints/coordinates';
import type { PreparedClusterJoint } from './soft-cluster-joint';

type Options = PreparedClusterJoint['settings'];

/** Motion and reaction along the free axis of a cluster joint. */
export interface SoftClusterAxisReaction {
  /** Signed displacement at the start of the step in metres or radians. */
  readonly position: number;
  /** Relative velocity along the free axis, using the start-of-step Jacobian. */
  readonly initialSpeed: number;
  readonly speed: number;
  /** Signed impulse applied on side B in N s or N m s. */
  readonly motorImpulse: number;
  readonly limitImpulse: number;
  /** Mean force or torque over the step in N or N m. */
  readonly motorEffort: number;
  readonly limitEffort: number;
}

const zero = [0, 0, 0];

/** Measure displacement or rotation on the free axis of a joint. */
export function freeCoordinate(
  o: Options,
  qa: number[],
  qb: number[],
  delta: number[],
  previous = o.state.angle
) {
  if (o.type === 'prismatic') {
    const linear = quaternionRotate(qa, o.axis);
    return { linear, angular: zero, position: dot(delta, linear), factor: 1 };
  }
  if (o.type !== 'hinge' && o.type !== 'revolute') return;
  // Material frames can change on fracture. Coordinates are measured
  // between the joint frames, so a new local basis adds no twist.
  qa = quaternionMultiply(qa, o.frameA);
  qb = quaternionMultiply(qb, o.frameB);
  let parent = qa;
  let angular = [...AXES[2]!];
  let axis = angular;
  if (o.type === 'hinge') {
    // Choose zero twist by the shortest rotation taking local B to local A.
    const normal = cross(o.axisB, o.axis);
    const angle = Math.atan2(length(normal), dot(o.axisB, o.axis));
    if (angle > 0) {
      const alignment = quaternionFromAxisAngle(unit(normal, 1e-12) ?? tangents(o.axis)[0], angle);
      parent = quaternionMultiply(qa, alignment);
    }
    axis = quaternionRotate(qa, o.axis);
    const b = quaternionRotate(qb, o.axisB);
    const divisor = 1 + dot(axis, b);
    // At opposite axes there is no unique twist. Resolve the swing first.
    if (divisor < 1e-10) return;
    // d(twist)/dt = (axis + b) . (omegaB - omegaA) / (1 + axis . b).
    angular = scale(add(axis, b), 1 / divisor);
  }
  const relative = quaternionMultiply(qb, quaternionConjugate(parent));
  return {
    linear: zero,
    angular,
    position: unwrap(twist(relative, axis), previous),
    factor: length(angular),
  };
}

type Coordinate = NonNullable<ReturnType<typeof freeCoordinate>>;

/** Solve on the free axis after eliminating the locked rows. A compliant motor
 * still delivers effort against a stationary stop. Only the motor is capped. */
export function axisDrive(o: Options, axis: Coordinate, dt: number, inverseMass: number) {
  const { motor, limits } = o.control;
  const { position, factor } = axis;
  const k = motor?.stiffness ?? 0;
  const gain = (motor?.damping ?? 0) + dt * k;
  let error = (motor?.target ?? 0) - position;
  if (!limits && o.type !== 'prismatic' && !o.continuous)
    error = Math.atan2(Math.sin(error), Math.cos(error));
  // Keep the displacement from an edited limit or distant position servo
  // on one branch of the angle. User velocities still need adequate substeps.
  const bound = o.continuous ? Math.PI / (2 * dt) : Infinity;
  const bias = gain ? (k / gain) * error : 0;
  const target = (motor?.speed ?? 0) + Math.max(-bound, Math.min(bound, bias));
  const softness = gain ? (motor?.model === 'acceleration' ? inverseMass : 1) / (dt * gain) : 0;
  const cap = (dt * (motor?.maxEffort ?? 0)) / factor;
  const clipped = (impulse: number) => Math.max(-cap, Math.min(cap, impulse));
  // Predict a crossing from inside. Recover existing penetration gradually.
  const lo = limits ? (limits[0]! - position) / dt : -Infinity;
  const hi = limits ? (limits[1]! - position) / dt : Infinity;
  const lower = lo > 0 ? Math.min(bound, lo * o.correction) : lo;
  const upper = hi < 0 ? Math.max(-bound, hi * o.correction) : hi;
  // The cached value is a physical impulse along the unit free axis.
  // Allow an uncapped stop reaction only while that stop is still engaged.
  function seed(impulse: number) {
    if (inverseMass <= 0) return 0;
    const min = hi <= 0 ? -Infinity : -cap;
    const max = lo >= 0 ? Infinity : cap;
    return Math.max(min, Math.min(max, impulse / factor));
  }

  let powered = 0;
  let stop = 0;
  function solve(freeSpeed: number) {
    if (inverseMass <= 0 || (!cap && !limits)) return 0;
    powered = cap ? clipped((target - freeSpeed) / (inverseMass + softness)) : 0;
    stop = 0;
    const predicted = freeSpeed + inverseMass * powered;
    const allowed = Math.max(lower, Math.min(upper, predicted));
    if (predicted !== allowed) {
      if (cap && softness > 0) powered = clipped((target - allowed) / softness);
      else if (cap && target !== allowed) powered = Math.sign(target - allowed) * cap;
      const total = (allowed - freeSpeed) / inverseMass;
      stop = total - powered;
      // Avoid subtracting a very large stalled motor and stop to integrate.
      return total;
    }
    return powered;
  }
  function reaction(initialSpeed: number, speed: number): SoftClusterAxisReaction {
    return {
      position,
      initialSpeed,
      speed,
      motorImpulse: powered * factor,
      limitImpulse: stop * factor,
      motorEffort: (powered * factor) / dt,
      limitEffort: (stop * factor) / dt,
    };
  }
  return { solve, reaction, seed };
}
