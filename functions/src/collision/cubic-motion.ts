/** Prescribed and cubic Hermite paths in pivot position and relative rotation-vector space. */
import {
  quaternionExp,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { readValue } from '../world/validate';
import {
  prescribedSegment,
  waypointSegment,
  checkTrajectory,
  type MotionTrajectory,
} from './prescribed-motion';
import { makePose } from './pose';
import type { Motion } from './rigid-sweep';
import { add, cross, length, scale, sub, type Vec } from './vector';

/** Derivatives at the start and end with respect to the normalized sweep fraction.
 * Omitted channels follow the constant-rate path. */
export interface MotionTangents {
  /** World pivot derivatives in metres per unit fraction. */
  readonly linear?: readonly [NumericInput, NumericInput];
  /** Derivatives of the world rotation vector, planar or spatial, in radians per unit fraction.
   * For non-collinear 3D rotation vectors these differ from angular velocity. */
  readonly angular?: readonly [NumericInput, NumericInput];
}

function segment(delta: Vec, input: MotionTangents['linear'], components: number, label: string) {
  if (input === undefined)
    return {
      speed: length(delta),
      acceleration: 0,
      at: (t: number) => scale(delta, t),
      rate: () => Array.from(delta),
    };
  if (!Array.isArray(input) || input.length !== 2)
    throw new RangeError(label + ' must contain two tangents');
  function tangent(value: unknown) {
    const a = readValue(label, value, { components, rule: 'finite' });
    return components === 1 ? [0, 0, a[0]!] : components === 2 ? [a[0]!, a[1]!, 0] : a;
  }
  const u = tangent(input[0]),
    v = tangent(input[1]);
  // The derivative is a quadratic Bezier curve. Its norm over the interval
  // cannot exceed the largest control norm. Acceleration varies linearly.
  const mid = sub(sub(scale(delta, 3), u), v);
  const speed = Math.max(length(u), length(mid), length(v));
  const acceleration = 2 * Math.max(length(sub(mid, u)), length(sub(v, mid)));
  return {
    speed,
    acceleration,
    velocityControls: [u, mid, v] as const,
    at(t: number) {
      const s = 1 - t;
      return add(scale(delta, t * t * (1 + 2 * s)), scale(sub(scale(u, s), scale(v, t)), t * s));
    },
    rate(t: number) {
      const s = 1 - t;
      return add(add(scale(u, s * s), scale(mid, 2 * t * s)), scale(v, t * t));
    },
  };
}

// The left Jacobian of the exponential map converts the derivative of
// the rotation vector to world angular velocity. Use series at the origin.
function angularRate(phi: Vec, derivative: Vec) {
  const angle = length(phi);
  const r = angle * angle;
  const a = angle < 1e-3 ? 0.5 - r / 24 + (r * r) / 720 : (2 * Math.sin(angle / 2) ** 2) / r;
  const b = angle < 1e-3 ? 1 / 6 - r / 120 + (r * r) / 5040 : (1 - Math.sin(angle) / angle) / r;
  const axis = cross(phi, derivative);
  return add(derivative, add(scale(axis, a), scale(cross(phi, axis), b)));
}

/** Integrate pivot speed only when reporting a cast hit. Splitting the
 * interval also handles reversals, where the speed has a cusp. */
function travel(rate: (t: number) => number[], limit: number, bound: number) {
  if (!limit || !bound) return 0;
  // Cap evaluations for oscillatory user profiles that never satisfy the estimator.
  let remaining = 65536;
  const speed = (t: number) => {
    if (--remaining < 0) throw new RangeError('pivot distance quadrature failed to converge');
    return length(rate(t));
  };
  function refine(a: number, b: number, fa: number, fm: number, fb: number, depth: number): number {
    const mid = (a + b) / 2;
    const l = speed((a + mid) / 2),
      r = speed((mid + b) / 2);
    const coarse = (fa + 4 * fm + fb) / 6;
    const fine = (fa + 4 * l + 2 * fm + 4 * r + fb) / 12;
    if (depth === 0 || (depth < 19 && Math.abs(fine - coarse) <= 1e-10 * bound))
      return (b - a) * (fine + (fine - coarse) / 15);
    return refine(a, mid, fa, l, fm, depth - 1) + refine(mid, b, fm, r, fb, depth - 1);
  }
  return refine(0, limit, speed(0), speed(limit / 2), speed(limit), 20);
}

/** Build a sweep motion from Hermite tangents or a prescribed trajectory. */
export function curvedMotion(
  base: Motion,
  dims: number,
  tangents?: MotionTangents,
  trajectory?: MotionTrajectory
): Motion {
  if (trajectory !== undefined) {
    checkTrajectory(trajectory);
    if (tangents !== undefined)
      throw new RangeError('trajectory and tangents are mutually exclusive');
  } else if (
    !tangents ||
    typeof tangents !== 'object' ||
    Array.isArray(tangents) ||
    Object.keys(tangents).some((k) => k !== 'linear' && k !== 'angular')
  )
    throw new TypeError('expected linear or angular motion tangents');
  const linearPath =
    trajectory?.linearWaypoints === undefined
      ? undefined
      : waypointSegment(base.move, trajectory.linearWaypoints, dims, 'linearWaypoints');
  const angularPath =
    trajectory?.angularWaypoints === undefined
      ? undefined
      : waypointSegment(
          base.spin,
          trajectory.angularWaypoints,
          dims === 2 ? 1 : 3,
          'angularWaypoints'
        );
  const hermite =
    trajectory === undefined ? segment(base.move, tangents?.linear, dims, 'linear') : undefined;
  const linear =
    hermite ??
    linearPath ??
    (trajectory?.linear !== undefined
      ? prescribedSegment(base.move, trajectory.linear, dims, 'linear')
      : segment(base.move, undefined, dims, 'linear'));
  const rotation =
    angularPath ??
    (trajectory?.angular !== undefined
      ? prescribedSegment(base.spin, trajectory.angular, dims === 2 ? 1 : 3, 'angular')
      : segment(base.spin, tangents?.angular, dims === 2 ? 1 : 3, 'angular'));
  // omega = integral R(s*phi) phi' ds from s=0 to 1. Differentiating
  // bounds |omega'| by |phi''| + |phi'|²/2, including a changing axis.
  const speed = rotation.speed;
  const alpha = (speed: number) =>
    rotation.acceleration +
    (dims === 3 && (tangents?.angular || trajectory?.angular || angularPath)
      ? 0.5 * speed ** 2
      : 0);
  const angularAcceleration = alpha(speed);
  if (
    !Number.isFinite(
      linear.speed +
        linear.acceleration +
        speed ** 2 +
        angularAcceleration +
        (speed ** 2 + angularAcceleration) * base.radius
    )
  )
    throw new RangeError(trajectory ? 'trajectory sweep overflow' : 'cubic sweep overflow');
  return {
    ...base,
    angle: speed,
    curve: {
      speed: linear.speed,
      acceleration: linear.acceleration,
      angularAcceleration,
      ...(hermite?.velocityControls ? { linearVelocityControls: hermite.velocityControls } : {}),
      distance: linearPath?.distance ?? ((t) => travel(linear.rate, t, linear.speed)),
      ...(linearPath || angularPath
        ? {
            interval(t: number) {
              const pivot = linearPath?.interval(t),
                turn = angularPath?.interval(t);
              const angle = turn?.speed ?? speed;
              return {
                end: Math.min(pivot?.end ?? 1, turn?.end ?? 1),
                speed: pivot?.speed ?? linear.speed,
                angle,
                angularAcceleration: alpha(angle),
              };
            },
          }
        : {}),
      at(t) {
        const phi = rotation.at(t);
        const turn = quaternionExp([0, ...scale(phi, 0.5)]);
        const center = add(base.pivot, linear.at(t));
        return {
          center,
          move: linear.rate(t),
          spin: angularRate(phi, rotation.rate(t)),
          pose: makePose(
            add(center, quaternionRotate(turn, base.offset)),
            quaternionMultiply(turn, [...base.pose.rotation])
          ),
        };
      },
    },
  };
}
