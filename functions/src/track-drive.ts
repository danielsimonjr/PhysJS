/** Cross-drive transmission for a pair of pin-connected tracks. */
import type { BodyHandle, JointHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import {
  createArticulatedTrack,
  type ArticulatedTrack,
  type ArticulatedTrackOptions,
} from './articulated-track';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, neg, scale } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { PendingLoads, requireEnabledChassis } from './dynamics/pending-loads';
import { addClutch, getClutchState, setClutch, type ClutchState } from './joints/clutch';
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
  /** Maximum torque transferred between the two sprockets (N m). */
  readonly lockTorque: number;
  /** Maximum torque of each individual brake (N m). */
  readonly brakeTorque: number;
  /** Optional independent heating, fade and wear of the three friction packs. */
  readonly lockThermal?: ClutchThermalOptions;
  readonly brakeThermal?: ClutchThermalOptions;
}

/** Stable handles and IDs. The world owns all of the evolving state. */
export interface TrackDrive {
  readonly chassis: BodyHandle;
  readonly carrier: BodyHandle;
  readonly input: JointHandle;
  readonly left: ArticulatedTrack;
  readonly right: ArticulatedTrack;
  readonly differential: string;
  readonly lock: string;
  readonly leftBrake: string;
  readonly rightBrake: string;
}

export interface TrackDriveInput {
  /** Signed input torque about chassis +X, reacted on the chassis (N m). */
  readonly torque: number;
  /** Fractions of capacity, each in [0,1]. Omitted packs release. */
  readonly lock?: number;
  readonly leftBrake?: number;
  readonly rightBrake?: number;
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
  options: TrackDriveOptions
): TrackDrive {
  if (world.dims !== 3) throw new RangeError('expected a 3D world');
  requireEnabledChassis(world, chassis);
  fields('track drive', options, [
    'id',
    'gauge',
    'track',
    'carrier',
    'lockTorque',
    'brakeTorque',
    'lockThermal',
    'brakeThermal',
  ]);
  const { id, track, carrier, lockThermal, brakeThermal } = options;
  if (typeof id !== 'string' || !id.trim()) throw new TypeError('expected a nonempty drive id');
  requireRecord('drive track', track);
  if ('continuousDrive' in track) throw new TypeError('track drive manages continuousDrive');
  const center = vector('track center', track.center);
  const gauge = scalar('gauge', options.gauge);
  if (gauge <= scalar('width', track.width)) throw new RangeError('gauge must exceed track width');
  fields('carrier', carrier, ['mass', 'inertia']);
  const mass = scalar('carrier mass', carrier.mass);
  const inertia = readValue('carrier inertia', carrier.inertia, {
    components: 3,
    rule: 'positive',
  });
  const lockTorque = scalar('lock torque', options.lockTorque, 'nonNegative');
  const brakeTorque = scalar('brake torque', options.brakeTorque, 'nonNegative');
  const lock = id + '.lock',
    leftBrake = id + '.leftBrake',
    rightBrake = id + '.rightBrake';
  const make = (side: number) =>
    createArticulatedTrack(world, chassis, {
      ...track,
      center: add(center, [(side * gauge) / 2, 0, 0]),
      continuousDrive: true,
    });
  const pose = bodyPose(world, chassis);
  const position = pointToWorld(pose, center);
  const saved = snapshot(world);
  try {
    const left = make(-1),
      right = make(1);
    const body = addBody(world, {
      type: 'dynamic',
      mass,
      inertia,
      position,
      rotation: [...pose.rotation],
      linearVelocity: velocityAtPoint(world, chassis, position),
      angularVelocity: getAngularVelocity(world, chassis),
    });
    const input = addJoint(world, {
      type: 'hinge',
      bodyA: chassis,
      bodyB: body,
      anchorA: position,
      axis: directionToWorld(pose, [1, 0, 0]),
      continuousAngle: true,
    });
    const l = left.sprocket.axle,
      r = right.sprocket.axle;
    addPlanetary(world, { id, ports: [input, l, r] });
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
  for (const [joint, body] of [
    [d.input, d.carrier],
    [a.axle, a.body],
    [b.axle, b.body],
  ] as const) {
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
  check(planetaries?.get(d.differential), d.input, a.axle, b.axle);
  check(clutches?.get(d.lock), a.axle, b.axle);
  check(clutches?.get(d.leftBrake), a.axle, false);
  check(clutches?.get(d.rightBrake), b.axle, false);
}

/** Queue torque for one world step and set held pack commands. Validate the whole command first. */
export function applyTrackDrive(world: World, d: TrackDrive, input: TrackDriveInput): void {
  fields('track drive input', input, ['torque', 'lock', 'leftBrake', 'rightBrake']);
  const torque = scalar('input torque', input.torque, 'finite');
  const packs = (['lock', 'leftBrake', 'rightBrake'] as const).map((key) => {
    const amount = input[key] === undefined ? 0 : scalar(key, input[key], 'nonNegative');
    if (amount > 1) throw new RangeError(key + ' must be in [0,1]');
    return { id: d[key], modulation: amount };
  });
  checkDrive(world, d);
  requireEnabledChassis(world, d.chassis);
  for (const body of [d.carrier, d.left.sprocket.body, d.right.sprocket.body])
    if (!isBodyEnabled(world, body)) throw new RangeError('disabled track drive shaft');
  const load = scale(directionToWorld(bodyPose(world, d.chassis), [1, 0, 0]), torque);
  const pending = new PendingLoads(world);
  if (torque !== 0) {
    pending.add(d.carrier, [0, 0, 0], load);
    if (getBodyType(world, d.chassis) === 'dynamic') pending.add(d.chassis, [0, 0, 0], neg(load));
  }
  for (const { id, modulation } of packs) setClutch(world, id, { modulation });
  pending.commit();
}

/** Sample live shaft speeds and signed reactions from the last completed solve. */
export function getTrackDriveState(world: World, d: TrackDrive): TrackDriveState {
  checkDrive(world, d);
  const differential = getPlanetaryState(world, d.differential);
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
    lock,
    leftBrake,
    rightBrake,
    left: axle(0, leftBrake),
    right: axle(1, rightBrake),
    slipPower,
  };
}
