import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { dot } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { applyRayWheel, type WheelContact } from './dynamics/controller';
import { getBodyType, getMass } from './world/bodies';
import { readValue } from './world/validate';

/** Four equal tyres on a rectangular footprint, local forward +Z and up +Y. */
export interface VehicleOptions {
  readonly wheelbase: number;
  readonly track: number;
  /** Height of the four suspension mounts relative to the chassis origin. */
  readonly anchorY: number;
  readonly radius: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly friction: number;
  readonly cornering: number;
  /** Centre steering limit in radians. */
  readonly maxSteer: number;
  /** Combined torque of all four service brakes in N m. */
  readonly maxBrakeTorque: number;
  /** Front axle fractions, each in [0,1]. */
  readonly frontBrake: number;
  readonly frontDrive: number;
  /** Ordered pairs of shaft rpm and full-throttle torque in N m. */
  readonly torqueCurve: readonly (readonly number[])[];
  readonly gears: readonly number[];
  readonly reverseRatio: number;
  readonly finalDrive: number;
  readonly efficiency: number;
}

export interface Vehicle {
  readonly chassis: BodyHandle;
  readonly options: VehicleOptions;
}

export interface VehicleInput {
  readonly throttle: number;
  readonly brake: number;
  /** Signed steering in [-1,1]. Positive steers toward +X. */
  readonly steering: number;
  /** -1 reverse, 0 neutral, 1 through gears.length forward. */
  readonly gear: number;
}

export interface VehicleWheel {
  readonly anchor: readonly number[];
  readonly steering: number;
  /** Estimated signed speed at the tyre in m/s relative to the world. */
  readonly speed: number;
  /** Requested torque before traction clipping in N m. */
  readonly driveTorque: number;
  readonly contact: WheelContact | undefined;
}

export interface VehicleTelemetry {
  readonly rpm: number;
  readonly engineTorque: number;
  readonly ratio: number;
  /** Front -X, front +X, rear -X, rear +X. */
  readonly wheels: readonly VehicleWheel[];
}

function chassisMass(world: World, chassis: BodyHandle): number {
  if (world.dims !== 3 || getBodyType(world, chassis) !== 'dynamic')
    throw new RangeError('Expected a dynamic 3D chassis');
  return scalar('chassis mass', getMass(world, chassis));
}

/** Validate and detach an authored driveline and suspension from its input data. */
export function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions): Vehicle {
  chassisMass(world, chassis);
  const positive = [
    'wheelbase',
    'track',
    'radius',
    'restLength',
    'stiffness',
    'maxSteer',
    'reverseRatio',
    'finalDrive',
  ] as const;
  const nonnegative = ['damping', 'friction', 'cornering', 'maxBrakeTorque'] as const;
  const fractions = ['frontDrive', 'frontBrake', 'efficiency'] as const;
  fields('vehicle', options, [
    ...positive,
    ...nonnegative,
    ...fractions,
    'anchorY',
    'torqueCurve',
    'gears',
  ]);
  for (const name of positive) scalar(name, options[name]);
  for (const name of nonnegative) scalar(name, options[name], 'nonNegative');
  for (const name of fractions) scalar(name, options[name], 'unitInterval');
  scalar('anchorY', options.anchorY, 'finite');
  if (options.maxSteer >= Math.atan2(2 * options.wheelbase, options.track))
    throw new RangeError('Steering would turn an inner wheel past 90 degrees');
  if (!Array.isArray(options.gears) || !options.gears.length)
    throw new TypeError('Expected positive gear ratios');
  const gears = Object.freeze(Array.from(options.gears, (ratio) => scalar('gear ratio', ratio)));
  if (!Array.isArray(options.torqueCurve) || options.torqueCurve.length < 2)
    throw new TypeError('Expected at least two torque curve samples');
  let last = -1;
  const torqueCurve = Object.freeze(
    Array.from(options.torqueCurve, (pair) => {
      const sample = readValue('torqueCurve', pair, { components: 2, rule: 'nonNegative' });
      if (sample[0]! <= last) throw new RangeError('Engine rpm must increase strictly');
      last = sample[0]!;
      return Object.freeze(sample);
    })
  );
  return Object.freeze({ chassis, options: Object.freeze({ ...options, gears, torqueCurve }) });
}

function engineTorque(options: VehicleOptions, rpm: number): number {
  const curve = options.torqueCurve;
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1]!,
      b = curve[i]!;
    if (rpm <= b[0]!) {
      const t = (rpm - a[0]!) / (b[0]! - a[0]!);
      return a[1]! + t * (b[1]! - a[1]!);
    }
  }
  return 0;
}

/** Apply suspension, drive, steering and braking loads once before each fixed step. */
export function applyVehicle(
  world: World,
  vehicle: Vehicle,
  input: VehicleInput,
  dt: number
): VehicleTelemetry {
  const { options: o, chassis } = vehicle;
  const mass = chassisMass(world, chassis);
  scalar('dt', dt);
  fields('vehicle input', input, ['throttle', 'brake', 'steering', 'gear']);
  const { throttle, brake, steering, gear } = input;
  scalar('throttle', throttle, 'unitInterval');
  scalar('brake', brake, 'unitInterval');
  scalar('steering', steering, 'finite');
  if (Math.abs(steering) > 1) throw new RangeError('Steering outside [-1,1]');
  if (!Number.isInteger(gear) || gear < -1 || gear > o.gears.length)
    throw new RangeError('Unavailable gear');
  const ratio = scalar(
    'drive ratio',
    o.finalDrive * (gear === -1 ? -o.reverseRatio : gear === 0 ? 0 : o.gears[gear - 1]!),
    'finite'
  );
  const pose = bodyPose(world, chassis);
  const curvature = Math.tan(o.maxSteer * steering) / o.wheelbase;
  const wheels = Array.from({ length: 4 }, (_, i) => {
    const front = i < 2;
    const x = ((i % 2 === 0 ? -1 : 1) * o.track) / 2;
    const anchor = [x, o.anchorY, ((front ? 1 : -1) * o.wheelbase) / 2];
    // All wheel axes intersect the rear axle at the same instantaneous turn centre.
    const angle = front ? Math.atan2(o.wheelbase * curvature, 1 - x * curvature) : 0;
    const forward = [Math.sin(angle), 0, Math.cos(angle)];
    const hub = pointToWorld(pose, [x, o.anchorY - o.restLength, anchor[2]!]);
    const speed = dot(velocityAtPoint(world, chassis, hub), directionToWorld(pose, forward));
    const share = (front ? o.frontDrive : 1 - o.frontDrive) / 2;
    const brakeShare = (front ? o.frontBrake : 1 - o.frontBrake) / 2;
    return { anchor, steering: angle, forward, speed, share, brakeShare };
  });
  const road = wheels.reduce((speed, w) => speed + w.speed * w.share, 0);
  const rpm = scalar(
    'engine rpm',
    Math.max(o.torqueCurve[0]![0]!, (Math.abs(road * ratio) * 30) / (Math.PI * o.radius)),
    'nonNegative'
  );
  const torque = engineTorque(o, rpm) * throttle;
  const axleTorque = scalar('axle torque', torque * ratio * o.efficiency, 'finite');
  const commands = wheels.map((w) => {
    const driveTorque = axleTorque * w.share;
    // Limit the viscous coefficient near rest to avoid reversing a rolling chassis.
    const resistance = Math.min(
      mass / (4 * dt),
      (brake * o.maxBrakeTorque * w.brakeShare) / (o.radius * Math.max(0.1, Math.abs(w.speed)))
    );
    return {
      ...w,
      driveTorque,
      drive: scalar('drive', driveTorque / o.radius, 'finite'),
      resistance: scalar('brake resistance', resistance, 'nonNegative'),
    };
  });
  return {
    rpm,
    engineTorque: torque,
    ratio,
    wheels: commands.map(({ anchor, steering, forward, speed, driveTorque, drive, resistance }) => {
      const contact = applyRayWheel(world, chassis, {
        anchor,
        forward,
        direction: [0, -1, 0],
        radius: o.radius,
        restLength: o.restLength,
        stiffness: o.stiffness,
        damping: o.damping,
        friction: o.friction,
        cornering: o.cornering,
        drive,
        brake: resistance,
      });
      return { anchor, steering, speed, driveTorque, contact };
    }),
  };
}
