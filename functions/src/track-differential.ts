/** Speed-sensitive torque split and skid steering for a simple tracked driveline. */
import { fields, scalar } from './continuum/common';
import type { CVTPowertrainOptions, MappedPowertrainOptions } from './vehicle-powertrain';

export interface TrackDrivelineOptions {
  /** Maximum torque bias, at least one. One gives an open differential. */
  readonly maxBias: number;
  /** Optional massless automatic or CVT. Otherwise use the signed drive rating. */
  readonly powertrain?: MappedPowertrainOptions | CVTPowertrainOptions;
}

export interface TrackDifferentialInput {
  readonly maxBias: number;
  /** Entering left and right sprocket velocities in rad/s, forward positive. */
  readonly leftSpeed: number;
  readonly rightSpeed: number;
  /** Signed combined drive torque, N m. */
  readonly torque: number;
  /** Positive toward +X, reducing right torque. */
  readonly steering: number;
  /** Reverse the inner side above half steering. */
  readonly gyration?: boolean;
}

export interface TrackDifferentialTelemetry {
  /** Signed mean of the entering sprocket speeds, rad/s. */
  readonly speed: number;
  /** Speed-dependent torque ratio before steering. */
  readonly bias: number;
  /** Input and post-steering output torques, N m. */
  readonly inputTorque: number;
  readonly leftTorque: number;
  readonly rightTorque: number;
  /** Instantaneous powers in W at the entering velocities. Steering can add or remove work. */
  readonly inputPower: number;
  readonly outputPower: number;
}

/** Compute one analytical limited-slip split with no history or implied brake. */
export function trackDifferential(input: TrackDifferentialInput): TrackDifferentialTelemetry {
  fields('track differential', input, [
    'leftSpeed',
    'rightSpeed',
    'torque',
    'steering',
    'maxBias',
    'gyration',
  ]);
  const { leftSpeed, rightSpeed, torque, steering, maxBias, gyration } = input;
  scalar('left speed', leftSpeed, 'finite');
  scalar('right speed', rightSpeed, 'finite');
  scalar('input torque', torque, 'finite');
  if (scalar('maximum bias', maxBias) < 1)
    throw new RangeError('expected maximum bias of at least one');
  if (Math.abs(scalar('steering', steering, 'finite')) > 1)
    throw new RangeError('expected steering in [-1,1]');
  if (gyration !== undefined && typeof gyration !== 'boolean')
    throw new TypeError('expected boolean gyration');

  // Chrono's simple track differential ramps on the relative angular speed,
  // then assigns the larger share by speed magnitude, even for opposed shafts.
  const ramp = Math.min(1, Math.max(0, (Math.abs(leftSpeed - rightSpeed) - 0.25) * 4));
  const bias = 1 + (maxBias - 1) * ramp;
  const high = torque * (bias / (1 + bias));
  const low = torque - high;
  const favorLeft = Math.abs(leftSpeed) < Math.abs(rightSpeed);
  const factor = 1 - Math.abs(steering) * (gyration ? 2 : 1);
  const leftTorque = (favorLeft ? high : low) * (steering < 0 ? factor : 1);
  const rightTorque = (favorLeft ? low : high) * (steering > 0 ? factor : 1);
  const speed = 0.5 * leftSpeed + 0.5 * rightSpeed;
  return {
    speed,
    bias,
    inputTorque: torque,
    leftTorque,
    rightTorque,
    inputPower: scalar('track input power', torque * speed, 'finite'),
    outputPower: scalar(
      'track output power',
      leftTorque * leftSpeed + rightTorque * rightSpeed,
      'finite'
    ),
  };
}
