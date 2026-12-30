/** Cross-drive transmission for a pair of pin-connected tracks. */
import type { BodyHandle, JointHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import {
  createArticulatedTrack,
  type ArticulatedTrack,
  type ArticulatedTrackOptions,
} from './articulated-track';
import type { TrackRoute, RoutedTrackOptions } from './track-route';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, neg, scale } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { PendingLoads, requireEnabledChassis } from './dynamics/pending-loads';
import {
  addClutch,
  getClutchState,
  setClutch,
  setTrackBrake,
  type ClutchState,
} from './joints/clutch';
import type { ClutchThermalOptions } from './joints/clutch-thermal';
import { addJoint } from './joints/joints';
import { addPlanetary, getPlanetaryState, type PlanetaryState } from './joints/planetary';
import { addBody, getAngularVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { snapshot, restore } from './world/snapshot';
import { readValue, requireRecord } from './world/validate';

export interface TrackDriveOptions {
  /** Differential ID and prefix for the clutch IDs. */
  readonly id: string;
  /** Distance between the two belt centre lines along chassis X (m). */
  readonly gauge: number;
  /** Common geometry. The centre is midway between both belts. */
  readonly track: Omit<ArticulatedTrackOptions, 'continuousDrive'>;
  /** Additional carrier body at the centre, in kg and principal kg m². */
  readonly carrier: { readonly mass: number; readonly inertia: NumericInput };
  /** Optional longitudinal drive shaft and ideal right-angle reduction.
   * Ratio is carrier speed / pinion speed in (0,1), both relative to the chassis. */
  readonly conical?: {
    readonly ratio: number;
    readonly mass: number;
    readonly inertia: NumericInput;
  };
  /** Maximum torque transferred between the two sprockets (N m). */
  readonly lockTorque: number;
  /** Maximum torque of each individual brake (N m). */
  readonly brakeTorque: number;
  /** Optional independent heating, fade and wear of the three friction packs. */
  readonly lockThermal?: ClutchThermalOptions;
  readonly brakeThermal?: ClutchThermalOptions;
}

/** Separate measured pin routes, roller stations and wheel mass properties for each belt.
 * Track centre now locates the midpoint of the two sprocket centres. */
export interface RoutedTrackDriveOptions extends Omit<TrackDriveOptions, 'track'> {
  readonly track: Omit<RoutedTrackOptions, 'route' | 'continuousDrive'>;
  readonly routes: {
    readonly left: TrackRoute;
    readonly right: TrackRoute;
    readonly mirrorMounts?: boolean;
  };
}

function mirrorMounts(o: RoutedTrackDriveOptions['track']) {
  const mirror = (p: NumericInput) => {
    const v = vector('track mount', p);
    v[0] = -v[0]!;
    return v;
  };
  const a = o.roadArm,
    b = o.idlerCarrier;
  return {
    ...o,
    ...(a && {
      roadArm: {
        ...a,
        center: mirror(a.center),
        pivot: mirror(a.pivot),
        ...(a.shock && {
          shock: { ...a.shock, chassis: mirror(a.shock.chassis), arm: mirror(a.shock.arm) },
        }),
      },
    }),
    ...(b && {
      idlerCarrier: {
        ...b,
        center: mirror(b.center),
        guide: mirror(b.guide),
        tensioner: {
          ...b.tensioner,
          chassis: mirror(b.tensioner.chassis),
          carrier: mirror(b.tensioner.carrier),
        },
      },
    }),
  };
}

/** Stable handles and IDs. The world owns all of the evolving state. */
export interface TrackDrive {
  readonly chassis: BodyHandle;
  readonly carrier: BodyHandle;
  /** Transverse carrier hinge, including when driven through a reduction. */
  readonly input: JointHandle;
  /** Pinion body, longitudinal input hinge and coupling ID, when fitted. */
  readonly conical?: {
    readonly body: BodyHandle;
    readonly shaft: JointHandle;
    readonly id: string;
  };
  readonly left: ArticulatedTrack;
  readonly right: ArticulatedTrack;
  readonly differential: string;
  readonly lock: string;
  readonly leftBrake: string;
  readonly rightBrake: string;
}

export interface TrackDriveInput {
  /** Use constant torque opposing the entering axle rate for service brakes.
   * Default shaft brakes and the parking brake can hold a stationary shaft. */
  readonly brakeModel?: 'shaft' | 'sampled';
  /** Signed input torque (N m) about chassis +Z on the pinion if fitted,
   * otherwise +X on the carrier. Reacted on the chassis. */
  readonly torque: number;
  /** Fractions of capacity, each in [0,1]. Omitted packs release. */
  readonly lock?: number;
  readonly leftBrake?: number;
  readonly rightBrake?: number;
  /** Common service brake in [0,1], additive with the individual brakes. */
  readonly brake?: number;
  /** Inner brake command in [-1,1]. Positive brakes the right track. */
  readonly steering?: number;
  /** Request full modulation of both brakes, subject to their available torque. */
  readonly parkingBrake?: boolean;
}

export interface TrackSprocketState {
  /** Axle speed relative to the chassis (rad/s). */
  readonly speed: number;
  /** Combined output from the differential, lock and brake, about +X (N m). */
  readonly torque: number;
  /** Signed power delivered to this axle relative to the chassis (W). */
  readonly power: number;
}

export interface TrackDriveState {
  /** Carrier, left and right in port order. */
  readonly differential: PlanetaryState;
  /** Signed mesh reactions (N m) and speeds (rad/s), when fitted. */
  readonly conical?: {
    /** Pinion speed relative to the chassis about +Z. */
    readonly speed: number;
    /** Carrier speed minus ratio times pinion speed. */
    readonly speedError: number;
    readonly pinionTorque: number;
    readonly carrierTorque: number;
    /** Mesh reaction alone, in chassis axes. Excludes the opposing engine torque. */
    readonly housingTorque: number[];
  };
  readonly lock: ClutchState;
  readonly leftBrake: ClutchState;
  readonly rightBrake: ClutchState;
  readonly left: TrackSprocketState;
  readonly right: TrackSprocketState;
  /** Sum of resisting torque times final slip speed in the three packs (W). */
  readonly slipPower: number;
}

/**
 * Build two belts, a freely rotating input and three friction packs atomically.
 * The differential constrains twice the carrier speed to the sum of the axle speeds.
 */
export function createTrackDrive(
  world: World,
  chassis: BodyHandle,
  options: TrackDriveOptions | RoutedTrackDriveOptions
): TrackDrive {
  if (world.dims !== 3) throw new RangeError('expected a 3D world');
  requireEnabledChassis(world, chassis);
  fields('track drive', options, [
    'id',
    'gauge',
    'track',
    'routes',
    'carrier',
    'conical',
    'lockTorque',
    'brakeTorque',
    'lockThermal',
    'brakeThermal',
  ]);
  const { id, track, carrier, conical, lockThermal, brakeThermal } = options;
  if (typeof id !== 'string' || !id.trim()) throw new TypeError('expected a nonempty drive id');
  requireRecord('drive track', track);
  if ('continuousDrive' in track) throw new TypeError('track drive manages continuousDrive');
  const center = vector('track center', track.center);
  const gauge = scalar('gauge', options.gauge);
  if (gauge <= scalar('width', track.width)) throw new RangeError('gauge must exceed track width');
  if ('routes' in options) {
    fields('track routes', options.routes, ['left', 'right', 'mirrorMounts']);
    if (
      options.routes.mirrorMounts !== undefined &&
      typeof options.routes.mirrorMounts !== 'boolean'
    )
      throw new TypeError('expected boolean mirrorMounts');
  }
  if (
    'doublePin' in track &&
    track.doublePin &&
    gauge <= track.doublePin.spacing + 2 * track.doublePin.radius
  )
    throw new RangeError('gauge must clear the outboard connector pins');
  fields('carrier', carrier, ['mass', 'inertia']);
  const mass = scalar('carrier mass', carrier.mass);
  const inertia = readValue('carrier inertia', carrier.inertia, {
    components: 3,
    rule: 'positive',
  });
  if (conical !== undefined) {
    fields('conical reduction', conical, ['ratio', 'mass', 'inertia']);
    if (scalar('conical ratio', conical.ratio) >= 1)
      throw new RangeError('conical reduction ratio must be less than one');
    scalar('pinion mass', conical.mass);
    readValue('pinion inertia', conical.inertia, { components: 3, rule: 'positive' });
  }
  const lockTorque = scalar('lock torque', options.lockTorque, 'nonNegative');
  const brakeTorque = scalar('brake torque', options.brakeTorque, 'nonNegative');
  const lock = id + '.lock',
    leftBrake = id + '.leftBrake',
    rightBrake = id + '.rightBrake';
  const make = (side: number) => {
    const base = { center: add(center, [(side * gauge) / 2, 0, 0]), continuousDrive: true };
    if ('routes' in options) {
      const t =
        side > 0 && options.routes.mirrorMounts ? mirrorMounts(options.track) : options.track;
      return createArticulatedTrack(world, chassis, {
        ...t,
        ...base,
        route: side < 0 ? options.routes.left : options.routes.right,
      });
    }
    return createArticulatedTrack(world, chassis, { ...options.track, ...base });
  };
  const pose = bodyPose(world, chassis);
  const position = pointToWorld(pose, center);
  const rotor = (config: TrackDriveOptions['carrier'], axis: number[]) => {
    const body = addBody(world, {
      type: 'dynamic',
      mass: config.mass,
      inertia: config.inertia,
      position,
      rotation: [...pose.rotation],
      linearVelocity: velocityAtPoint(world, chassis, position),
      angularVelocity: getAngularVelocity(world, chassis),
    });
    const shaft = addJoint(world, {
      type: 'hinge',
      bodyA: chassis,
      bodyB: body,
      anchorA: position,
      axis: directionToWorld(pose, axis),
      continuousAngle: true,
    });
    return { body, shaft };
  };
  const saved = snapshot(world);
  try {
    const left = make(-1),
      right = make(1);
    const { body, shaft: input } = rotor({ mass, inertia }, [1, 0, 0]);
    const l = left.sprocket.axle,
      r = right.sprocket.axle;
    addPlanetary(world, { id, ports: [input, l, r] });
    let reduction: TrackDrive['conical'];
    if (conical) {
      reduction = { ...rotor(conical, [0, 0, 1]), id: id + '.conical' };
      // Both hinge rates are relative to the same chassis. The zero-rate
      // datum balances coefficients, the hinge Jacobians react on the case.
      addPlanetary(world, {
        id: reduction.id,
        ports: [reduction.shaft, input, { fixed: true }],
        ratios: [-conical.ratio, 1, conical.ratio - 1],
        avoidPhaseDrift: false,
      });
    }
    addClutch(world, {
      id: lock,
      ports: [l, r],
      torqueLimit: lockTorque,
      modulation: 0,
      ...(lockThermal !== undefined && { thermal: lockThermal }),
    });
    for (const [name, axle] of [
      [leftBrake, l],
      [rightBrake, r],
    ] as const) {
      addClutch(world, {
        id: name,
        ports: [axle, { fixed: true }],
        torqueLimit: brakeTorque,
        modulation: 0,
        ...(brakeThermal !== undefined && { thermal: brakeThermal }),
      });
    }
    return {
      chassis,
      carrier: body,
      ...(reduction && { conical: reduction }),
      input,
      left,
      right,
      differential: id,
      lock,
      leftBrake,
      rightBrake,
    };
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}

function checkDrive(world: World, d: TrackDrive) {
  const a = d.left.sprocket,
    b = d.right.sprocket;
  const axles: [JointHandle, BodyHandle][] = [
    [d.input, d.carrier],
    [a.axle, a.body],
    [b.axle, b.body],
  ];
  if (d.conical) axles.push([d.conical.shaft, d.conical.body]);
  for (const [joint, body] of axles) {
    const j = world.joints.byHandle.get(joint);
    if (
      j?.type !== 'hinge' ||
      j.bodyA !== d.chassis ||
      j.bodyB !== body ||
      j.unwrappedAngle === undefined
    )
      throw new RangeError('missing track drive axle');
  }
  const { planetaries, clutches } = world.joints;
  const check = (
    p: { ports: readonly (JointHandle | false)[] } | undefined,
    ...ports: (JointHandle | false)[]
  ) => {
    if (!p || p.ports.length !== ports.length || ports.some((h, i) => h !== p.ports[i]))
      throw new RangeError('missing or mismatched track drive coupling');
  };
  if (d.conical) check(planetaries?.get(d.conical.id), d.conical.shaft, d.input, false);
  check(planetaries?.get(d.differential), d.input, a.axle, b.axle);
  check(clutches?.get(d.lock), a.axle, b.axle);
  check(clutches?.get(d.leftBrake), a.axle, false);
  check(clutches?.get(d.rightBrake), b.axle, false);
}

/** Queue torque for one world step and set held pack commands. Validate the whole command first. */
export function applyTrackDrive(world: World, d: TrackDrive, input: TrackDriveInput): void {
  fields('track drive input', input, [
    'torque',
    'lock',
    'leftBrake',
    'rightBrake',
    'brake',
    'steering',
    'parkingBrake',
    'brakeModel',
  ]);
  if (
    input.brakeModel !== undefined &&
    input.brakeModel !== 'shaft' &&
    input.brakeModel !== 'sampled'
  )
    throw new TypeError('expected shaft or sampled brakeModel');
  const sampled = input.brakeModel === 'sampled' && !input.parkingBrake;
  if (sampled && [d.leftBrake, d.rightBrake].some((id) => world.joints.clutches?.get(id)?.thermal))
    throw new RangeError('sampled service brakes do not support pack heat');
  const torque = scalar('input torque', input.torque, 'finite');
  const steering = input.steering === undefined ? 0 : scalar('steering', input.steering, 'finite');
  if (Math.abs(steering) > 1) throw new RangeError('steering must be in [-1,1]');
  if (input.parkingBrake !== undefined && typeof input.parkingBrake !== 'boolean')
    throw new TypeError('expected boolean parkingBrake');
  const fraction = (key: 'lock' | 'leftBrake' | 'rightBrake' | 'brake') => {
    const amount = input[key] === undefined ? 0 : scalar(key, input[key], 'nonNegative');
    if (amount > 1) throw new RangeError(key + ' must be in [0,1]');
    return amount;
  };
  const common = Math.max(fraction('brake'), input.parkingBrake ? 1 : 0);
  const lock = fraction('lock');
  const left = Math.min(1, common + fraction('leftBrake') + Math.max(0, -steering));
  const right = Math.min(1, common + fraction('rightBrake') + Math.max(0, steering));
  checkDrive(world, d);
  requireEnabledChassis(world, d.chassis);
  for (const body of [d.carrier, d.left.sprocket.body, d.right.sprocket.body])
    if (!isBodyEnabled(world, body)) throw new RangeError('disabled track drive shaft');
  if (d.conical && !isBodyEnabled(world, d.conical.body))
    throw new RangeError('disabled track drive shaft');
  const axis = d.conical ? [0, 0, 1] : [1, 0, 0];
  const load = scale(directionToWorld(bodyPose(world, d.chassis), axis), torque);
  const pending = new PendingLoads(world);
  if (torque !== 0) {
    pending.add(d.conical?.body ?? d.carrier, [0, 0, 0], load);
    if (getBodyType(world, d.chassis) === 'dynamic') pending.add(d.chassis, [0, 0, 0], neg(load));
  }
  setClutch(world, d.lock, { modulation: lock });
  setTrackBrake(world, d.leftBrake, left, sampled);
  setTrackBrake(world, d.rightBrake, right, sampled);
  pending.commit();
}

/** Sample live shaft speeds and signed reactions from the last completed solve. */
export function getTrackDriveState(world: World, d: TrackDrive): TrackDriveState {
  checkDrive(world, d);
  const differential = getPlanetaryState(world, d.differential);
  const gear = d.conical && getPlanetaryState(world, d.conical.id);
  const lock = getClutchState(world, d.lock),
    leftBrake = getClutchState(world, d.leftBrake),
    rightBrake = getClutchState(world, d.rightBrake);
  const axle = (index: 0 | 1, brake: ClutchState) => {
    const speed = differential.speeds[index + 1]!;
    const torque = differential.torques[index + 1]! + lock.torques[index]! + brake.torques[0]!;
    return { speed, torque, power: speed * torque };
  };
  const slipPower = [lock, leftBrake, rightBrake].reduce(
    (loss, p) => loss + Math.max(0, -p.torques[0]! * p.slipSpeed),
    0
  );
  return {
    differential,
    ...(gear && {
      conical: {
        speed: gear.speeds[0]!,
        speedError: gear.speed,
        pinionTorque: gear.torques[0]!,
        carrierTorque: gear.torques[1]!,
        housingTorque: [-gear.torques[1]!, 0, -gear.torques[0]!],
      },
    }),
    lock,
    leftBrake,
    rightBrake,
    left: axle(0, leftBrake),
    right: axle(1, rightBrake),
    slipPower,
  };
}
