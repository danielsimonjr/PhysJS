/** Prescribed pivot and rotation-vector offsets during a convex shape cast. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';
import { add, length, scale, sub, type Vec } from './vector';

/** A differentiable offset with bounds over the full normalized interval.
 * The caller guarantees both bounds, including between evaluated fractions.
 * The callback must be pure and give zero offset at fraction zero. */
export interface MotionProfile {
  /** Upper bound on the norm of the offset derivative. */
  readonly maxSpeed: number;
  /** Upper bound on the norm of the second derivative. */
  readonly maxAcceleration: number;
  /** Offset from the constant-rate path and its derivative per unit fraction. */
  sample(fraction: number): { offset: NumericInput; derivative: NumericInput };
}

/** Add a prescribed offset to either or both constant-rate channels. */
export interface MotionTrajectory {
  /** World pivot offset in metres. */
  readonly linear?: MotionProfile;
  /** Offset in world rotation-vector coordinates, in radians. */
  readonly angular?: MotionProfile;
}

const channels = new Set(['linear', 'angular']);

export function checkTrajectory(path: MotionTrajectory) {
  requireRecord('trajectory', path);
  rejectUnknownKeys('trajectory', path, channels);
  if (path.linear === undefined && path.angular === undefined)
    throw new TypeError('trajectory requires a linear or angular profile');
}

export function prescribedSegment(
  delta: Vec,
  profile: MotionProfile,
  components: number,
  label: string
) {
  if (!profile || typeof profile.sample !== 'function')
    throw new TypeError(label + ' trajectory requires a sample function');
  const { maxSpeed, maxAcceleration } = profile;
  if (!(
    Number.isFinite(maxSpeed) &&
    maxSpeed >= 0 &&
    Number.isFinite(maxAcceleration) &&
    maxAcceleration >= 0
  ))
    throw new RangeError(label + ' trajectory bounds must be finite and nonnegative');
  function read(name: string, data: NumericInput) {
    const p = readValue(label + ' trajectory ' + name, data, { components, rule: 'finite' });
    return components === 1 ? [0, 0, p[0]!] : components === 2 ? [p[0]!, p[1]!, 0] : p;
  }
  function evaluate(t: number) {
    const state = profile.sample(t);
    if (!state || typeof state !== 'object') throw new TypeError(label + ' trajectory sample');
    const offset = read('offset', state.offset);
    const derivative = read('derivative', state.derivative);
    const slack = 64 * Number.EPSILON * maxSpeed;
    if (length(derivative) > maxSpeed + slack)
      throw new RangeError(label + ' trajectory exceeds maxSpeed');
    if (t === 0) {
      if (offset.some((x) => x !== 0))
        throw new RangeError(label + ' trajectory must start at zero');
    } else {
      // Necessary integral and Taylor bounds from the initial sample.
      // They catch common input mistakes but cannot certify a black box.
      if (
        length(offset) > maxSpeed * t + slack ||
        length(sub(derivative, start.derivative)) > maxAcceleration * t + slack ||
        length(sub(offset, scale(start.derivative, t))) > 0.5 * maxAcceleration * t * t + slack
      )
        throw new RangeError(label + ' trajectory violates its derivative bounds');
    }
    return { offset, derivative };
  }
  const start = evaluate(0);
  const end = evaluate(1);
  // Advancement needs both values. Avoid calling the user twice at a pose.
  let last = start,
    lastT = 0;
  function state(t: number) {
    if (t === 0) return start;
    if (t === 1) return end;
    if (t !== lastT) {
      last = evaluate(t);
      lastT = t;
    }
    return last;
  }
  return {
    speed: length(delta) + maxSpeed,
    acceleration: maxAcceleration,
    at: (t: number) => add(scale(delta, t), state(t).offset),
    rate: (t: number) => add(delta, state(t).derivative),
  };
}
