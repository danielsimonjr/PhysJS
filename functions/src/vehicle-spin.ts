/** Transport spin angular momentum between moving world-space bearing axes. */
import { quaternionExp, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { directionToWorld, type Pose } from './collision/pose';
import { add, scale, sub, type Vec } from './collision/vector';
import { readValue } from './world/validate';
import type { VehicleOptions } from './vehicle';

/** One bearing's change of direction. Vectors are expressed in the world frame. */
export interface VehicleSpinReaction {
  /** Measured entering axis and predicted end axis, both unit vectors. */
  readonly axis: Vec;
  readonly predictedAxis: Vec;
  /** Predicted spin angular momentum, kg m²/s. */
  readonly angularMomentum: Vec;
  /** Torque in N m due to changing the axis, in addition to the scalar spin reaction. */
  readonly transportTorque: Vec;
}

export interface VehicleSpinTransport {
  readonly wheels: readonly VehicleSpinReaction[];
  /** Combined reaction of the transverse drive rotors on the chassis. */
  readonly drive: VehicleSpinReaction;
  /** Longitudinal crank, turbine, input and branch shafts where fitted. */
  readonly longitudinal?: VehicleSpinReaction;
  /** Sum of the four wheel and drive rotor vectors. */
  readonly angularMomentum: Vec;
  readonly transportTorque: Vec;
}

/** Bearing direction in an upright frame after steer followed by camber. */
export function steeredAxis(pose: Pose, heading: number, camber: number) {
  const c = Math.cos(camber);
  return directionToWorld(pose, [Math.cos(heading) * c, Math.sin(camber), -Math.sin(heading) * c]);
}

/** The assembly pose includes static toe and camber. A new steering command
 * can change the direction immediately, even on the very first step. */
export function initialSpinAxes(pose: Pose, o: VehicleOptions, wheelCount = 4) {
  const driveOffset = 3 * wheelCount;
  const axes = new Float64Array(driveOffset + (o.shaftDrive?.driveline ? 6 : 3));
  for (let i = 0; i < wheelCount; i++) {
    const heading = i < 2 ? (i === 0 ? 1 : -1) * (o.suspension?.steering?.toe ?? 0) : 0;
    axes.set(steeredAxis(pose, heading, o.camber?.[i] ?? 0), 3 * i);
  }
  axes.set(directionToWorld(pose, [1, 0, 0]), driveOffset);
  if (o.shaftDrive?.driveline) axes.set(directionToWorld(pose, [0, 0, 1]), driveOffset + 3);
  return axes;
}

export function checkedSpinAxes(value: unknown, components: number) {
  const a = readValue('spinAxes', value, { components, rule: 'finite' });
  for (let i = 0; i < components; i += 3) {
    if (Math.abs(Math.hypot(a[i]!, a[i + 1]!, a[i + 2]!) - 1) > 1e-9)
      throw new RangeError('expected unit spin axes');
  }
  return a;
}

/** Shared bearing direction for inertial feedback and momentum transport. */
export function predictedBearingAxis(steered: Vec, omega: Vec, dt: number) {
  const turn = scale(omega, dt / 2);
  return omega.some((x) => x !== 0)
    ? quaternionRotate(quaternionExp([0, ...turn]), Array.from(steered))
    : steered;
}

/** The wheel solver has already applied (old - next) * axis / dt.
 * Include the measured error of the previous prediction and predict the
 * carrier turn at constant angular velocity. The net angular impulse is
 * exactly old * previousAxis - next * predictedAxis, even after an impact. */
export function spinReaction(
  history: Float64Array,
  index: number,
  axis: Vec,
  omega: Vec,
  old: number,
  next: number,
  dt: number,
  steered: Vec = axis
): VehicleSpinReaction {
  const previous = Array.from(history.subarray(3 * index, 3 * index + 3));
  const predictedAxis = predictedBearingAxis(steered, omega, dt);
  const impulse = add(scale(sub(previous, axis), old), scale(sub(axis, predictedAxis), next));
  return {
    axis,
    predictedAxis,
    angularMomentum: scale(predictedAxis, next),
    transportTorque: scale(impulse, 1 / dt),
  };
}

export function spinTransport(
  wheels: VehicleSpinReaction[],
  drive: VehicleSpinReaction,
  longitudinal?: VehicleSpinReaction
): VehicleSpinTransport {
  const sum = (field: 'angularMomentum' | 'transportTorque') =>
    wheels.reduce<Vec>(
      (total, w) => add(total, w[field]),
      longitudinal ? add(drive[field], longitudinal[field]) : drive[field]
    );
  const angularMomentum = sum('angularMomentum'),
    transportTorque = sum('transportTorque');
  if (![...angularMomentum, ...transportTorque].every(Number.isFinite))
    throw new RangeError('spin transport overflow');
  return { wheels, drive, ...(longitudinal && { longitudinal }), angularMomentum, transportTorque };
}
