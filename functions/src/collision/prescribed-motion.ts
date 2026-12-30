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

/** A knot of a piecewise linear pivot or rotation-vector offset.
 * Fraction zero is implicit with zero offset. Include the endpoint at one. */
export interface MotionWaypoint {
  readonly fraction: number;
  readonly offset: NumericInput;
}

/** Add a prescribed offset to either or both constant-rate channels. */
export interface MotionTrajectory {
  /** World pivot offset in metres. */
  readonly linear?: MotionProfile;
  /** Offset in world rotation-vector coordinates, in radians. */
  readonly angular?: MotionProfile;
  /** Alternative to linear, allowing abrupt changes in pivot velocity. */
  readonly linearWaypoints?: readonly MotionWaypoint[];
  /** Alternative to angular, allowing abrupt changes in rotation-vector rate. */
  readonly angularWaypoints?: readonly MotionWaypoint[];
}

const channels = new Set(['linear', 'angular', 'linearWaypoints', 'angularWaypoints']);

export function checkTrajectory(path: MotionTrajectory) {
  requireRecord('trajectory', path);
  rejectUnknownKeys('trajectory', path, channels);
  if (path.linear !== undefined && path.linearWaypoints !== undefined)
    throw new RangeError('linear profile and linearWaypoints are mutually exclusive');
  if (path.angular !== undefined && path.angularWaypoints !== undefined)
    throw new RangeError('angular profile and angularWaypoints are mutually exclusive');
  if (
    path.linear === undefined &&
    path.angular === undefined &&
    path.linearWaypoints === undefined &&
    path.angularWaypoints === undefined
  )
    throw new TypeError('trajectory requires a linear or angular profile or waypoints');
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

const waypointKeys = new Set(['fraction', 'offset']);

/** Copy knots once, retaining the exact positions at corners. Prefix lengths
 * give pivot travel without integrating across jumps in velocity. */
export function waypointSegment(
  delta: Vec,
  input: readonly MotionWaypoint[],
  components: number,
  label: string
) {
  if (!Array.isArray(input) || !input.length)
    throw new RangeError(label + ' requires an array ending at fraction one');
  const points = [{ t: 0, position: [0, 0, 0], distance: 0 }];
  const rates: number[][] = [];
  const speeds: number[] = [];
  let speed = 0;
  for (const knot of input) {
    requireRecord(label, knot);
    rejectUnknownKeys(label, knot, waypointKeys);
    const t = knot.fraction;
    const start = points[points.length - 1]!;
    if (typeof t !== 'number' || !(t > start.t && t <= 1))
      throw new RangeError(label + ' fractions must increase strictly in (0,1]');
    const a = readValue(label + ' offset', knot.offset, { components, rule: 'finite' });
    const offset = components === 1 ? [0, 0, a[0]!] : components === 2 ? [a[0]!, a[1]!, 0] : a;
    const position = add(scale(delta, t), offset);
    const step = sub(position, start.position);
    const rate = step.map((x) => x / (t - start.t));
    const magnitude = length(rate);
    if (!Number.isFinite(magnitude)) throw new RangeError(label + ' velocity overflow');
    speed = Math.max(speed, magnitude);
    speeds.push(magnitude);
    rates.push(rate);
    points.push({ t, position, distance: start.distance + length(step) });
  }
  if (points[points.length - 1]!.t !== 1) throw new RangeError(label + ' must end at fraction one');
  // Right derivative at internal knots, left derivative at the final endpoint.
  function index(t: number) {
    let lo = 0,
      hi = points.length - 1;
    while (lo + 1 < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (points[mid]!.t <= t) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  return {
    speed,
    acceleration: 0,
    interval(t: number) {
      const i = index(t);
      return { end: points[i + 1]!.t, speed: speeds[i]! };
    },
    at(t: number) {
      if (t === 1) return points[points.length - 1]!.position;
      const i = index(t),
        a = points[i]!;
      return add(a.position, scale(rates[i]!, t - a.t));
    },
    rate: (t: number) => rates[index(t)]!,
    distance(t: number) {
      if (t === 1) return points[points.length - 1]!.distance;
      const i = index(t),
        a = points[i]!;
      return a.distance + (t - a.t) * speeds[i]!;
    },
  };
}
