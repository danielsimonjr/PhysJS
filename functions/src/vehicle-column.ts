/** Rotary handwheel, torsion bar and rack pinion for a physical steering rack. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, type Pose } from './collision/pose';
import { add, dot } from './collision/vector';
import { fields, scalar } from './continuum/common';

import {
  addJoint,
  getJoint,
  getJointAxisCoordinate,
  getJointCoordinate,
  getJointReaction,
  replaceJoint,
  setJointMotor,
  setJointServo,
} from './joints/joints';
import { getBodyType, getLinearVelocity, isBodyEnabled } from './world/bodies';
import {
  checkedCardan,
  checkedRotor,
  columnRotor,
  mountCardan,
  checkCardan,
  cardanState,
  type VehicleCardanOptions,
  type VehicleCardan,
  type VehicleCardanState,
} from './vehicle-cardan';
import {
  checkedTelescope,
  checkTelescope,
  mountTelescope,
  telescopeState,
  type VehicleTelescopeOptions,
  type VehicleTelescope,
  type VehicleTelescopeState,
} from './vehicle-telescope';
import type { Vehicle } from './vehicle';
import type { VehicleSteeringOptions } from './vehicle-steering';

export interface VehicleSteeringRotor {
  /** Additional rotating assembly mass in kg and principal moments in rotor axes, kg m². */
  readonly mass: number;
  readonly inertia: readonly number[];
}

export interface VehicleColumnOptions {
  /** Shaft path length from the pinion to the handwheel, in m. */
  readonly length: number;
  /** Signed chassis X station in metres. Default zero. */
  readonly offset?: number;
  readonly pinion: VehicleSteeringRotor;
  readonly handwheel: VehicleSteeringRotor;
  /** Torsion bar stiffness in N m/rad and damping in N m s/rad. */
  readonly stiffness: number;
  readonly damping: number;
  /** One inclined shaft or two phased Cardan joints. Default coaxial column. */
  readonly cardan?: VehicleCardanOptions;
  /** Optional handwheel sliding along the last section of the column. */
  readonly telescope?: VehicleTelescopeOptions;
  /** Rack clearance on each side of the nominal tooth position in metres. Default zero. */
  readonly backlash?: number;
  /** Optional electric assist at the pinion. Sampled on each steering command. */
  readonly assist?: {
    /** Torque gain on elastic bar torque at standstill. */
    readonly gain: number;
    /** Longitudinal speed in m/s at which the gain halves. */
    readonly fadeSpeed: number;
    /** Torque and free-speed limits of the motor in N m and rad/s. */
    readonly maxTorque: number;
    readonly speed: number;
  };
}

export interface VehicleSteeringColumn {
  readonly pinion: BodyHandle;
  readonly handwheel: BodyHandle;
  readonly pinionJoint: JointHandle;
  readonly driverJoint: JointHandle;
  readonly torsionJoint: JointHandle;
  readonly cardan?: VehicleCardan;
  readonly telescope?: VehicleTelescope;
  /** Rack travel or Pitman arc in m per radian of positive pinion rotation. */
  readonly ratio: number;
}

export interface VehicleColumnState extends VehicleSteeringColumn {
  readonly cardan?: VehicleCardanState;
  readonly telescope?: VehicleTelescopeState;
  /** Handwheel target, actual angle and speed, rad and rad/s. */
  readonly target: number;
  readonly angle: number;
  readonly speed: number;
  /** Input end of the torsion bar relative to pinion, rad and rad/s. */
  readonly twist: number;
  readonly twistSpeed: number;
  /** Last driver torque at the upper bearing, bar and electric motor torques on the pinion, N m. */
  readonly driverTorque: number;
  readonly barTorque: number;
  readonly assistTorque: number;
  /** Elastic energy in J and nonnegative damping loss in W. */
  readonly energy: number;
  readonly dampingPower: number;
  /** Signed travel (rack or arc) minus ideal geared position, in m. */
  readonly meshError: number;
}

export function checkedColumn(input: VehicleColumnOptions, span?: number) {
  fields('steering column', input, [
    'length',
    'offset',
    'pinion',
    'handwheel',
    'stiffness',
    'damping',
    'assist',
    'backlash',
    'cardan',
    'telescope',
  ]);
  const length = scalar('column length', input.length);
  const offset = scalar('column offset', input.offset === undefined ? 0 : input.offset, 'finite');
  if (span !== undefined && Math.abs(offset) >= span / 2)
    throw new RangeError('pinion must be between rack eyes');
  const cardan = input.cardan === undefined ? undefined : checkedCardan(input.cardan, length);
  const upper = length - (cardan?.lowerLength ?? 0) - (cardan?.intermediate?.length ?? 0);
  const a = input.assist;
  if (a !== undefined) fields('steering assist', a, ['gain', 'fadeSpeed', 'maxTorque', 'speed']);
  return Object.freeze({
    length,
    ...(cardan && { cardan }),
    ...(input.telescope !== undefined && { telescope: checkedTelescope(input.telescope, upper) }),
    offset,
    pinion: checkedRotor('pinion', input.pinion),
    handwheel: checkedRotor('handwheel', input.handwheel),
    stiffness: scalar('column stiffness', input.stiffness),
    damping: scalar('column damping', input.damping, 'nonNegative'),
    backlash: scalar(
      'rack backlash',
      input.backlash === undefined ? 0 : input.backlash,
      'nonNegative'
    ),
    ...(a !== undefined && {
      assist: Object.freeze({
        gain: scalar('assist gain', a.gain, 'nonNegative'),
        fadeSpeed: scalar('assist fade speed', a.fadeSpeed),
        maxTorque: scalar('assist torque', a.maxTorque),
        speed: scalar('assist speed', a.speed),
      }),
    }),
  });
}
type Column = ReturnType<typeof checkedColumn>;

export function mountColumn(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  guide: JointHandle,
  mount: number[],
  travel: number,
  a: VehicleSteeringOptions,
  c: Column
): VehicleSteeringColumn {
  const radius = a.pinionRadius;
  const sign = Math.sign(travel),
    ratio = sign * radius;
  const lever = a.pitman?.lever ?? 1;
  if (c.backlash >= Math.abs(travel)) throw new RangeError('steering travel must exceed backlash');
  if (!a.pitman && Math.abs(c.offset) + Math.abs(travel) >= a.span / 2)
    throw new RangeError('rack travel must keep pinion between eyes');
  const axis = directionToWorld(pose, [0, 0, sign]);
  const sector = a.pitman;
  const center = sector
    ? add(mount, [
        ((sector.side === 'right' ? 1 : -1) * sector.width) / 2 + c.offset,
        radius,
        sector.lever,
      ])
    : add(mount, [c.offset, radius, 0]);
  const pinion = columnRotor(world, chassis, pose, c.pinion, center);
  // The upper bearing is always fixed to the chassis. With a telescope,
  // its rotor is a sleeve and the physical handwheel slides on the spline.
  const length = c.length - (c.telescope?.length ?? 0);
  const rotor = c.telescope?.sleeve ?? c.handwheel;
  const assembly =
    c.cardan && mountCardan(world, chassis, pose, sign, center, length, rotor, c.cardan);
  const input =
    assembly?.handwheel ?? columnRotor(world, chassis, pose, rotor, add(center, [0, 0, -length]));
  const reach = c.telescope && mountTelescope(world, chassis, input, c.handwheel, c.telescope);
  const handwheel = reach?.handwheel ?? input;
  const cardan = assembly?.cardan;
  const hinge = { type: 'hinge', axis, bodyA: chassis, continuousAngle: true } as const;
  const pinionJoint = addJoint(world, {
    ...hinge,
    bodyB: pinion,
    anchorA: bodyPose(world, pinion).position,
  });
  // The driver's rotary servo acts at the upper chassis bearing.
  const driverJoint = addJoint(world, {
    ...hinge,
    bodyB: input,
    ...(cardan && { axis: directionToWorld(bodyPose(world, input), [0, 0, sign]) }),
    anchorA: bodyPose(world, input).position,
    motorTarget: 0,
    motorStiffness: a.stiffness * radius ** 2,
    motorDamping: a.damping * radius ** 2,
    maxMotorTorque: a.maxForce * radius,
  });
  // Only the relative twist is driven. Each bearing already fixes five DOFs.
  const torsionJoint = addJoint(world, {
    type: 'generic',
    anchorA: bodyPose(world, pinion).position,
    bodyA: cardan?.output ?? input,
    bodyB: pinion,
    axis,
    lockedAxes: 0,
    continuousAxis: 'AngX',
    axisControls: {
      AngX: {
        motor: {
          target: 0,
          stiffness: c.stiffness,
          damping: c.damping,
          maxEffort: Number.MAX_VALUE,
        },
      },
    },
  });
  // The same bilateral or two-flank unilateral row as scalar mimic joints.
  // Shared chassis terms combine before the solver forms the effective mass.
  replaceJoint(world, guide, {
    ...getJoint(world, guide)!,
    mimic: {
      joint: pinionJoint,
      multiplier: ratio / lever,
      offset: 0,
      ...(c.backlash > 0 && { backlash: c.backlash / lever }),
    },
  });
  return Object.freeze({
    pinion,
    handwheel,
    pinionJoint,
    driverJoint,
    torsionJoint,
    ratio,
    ...(cardan && { cardan }),
    ...(reach && { telescope: reach.telescope }),
  });
}

export function checkColumn(world: World, v: Vehicle, c: VehicleSteeringColumn, active: boolean) {
  const rack = getJoint(world, v.rack!.joint)!;
  const pinion = getJoint(world, c.pinionJoint);
  const hand = getJoint(world, c.driverJoint);
  const spring = getJoint(world, c.torsionJoint);
  const bar = spring?.axisControls?.AngX;
  const input = v.options.suspension!.steering!.column!;
  const upper = c.telescope?.sleeve ?? c.handwheel;
  if (c.telescope) checkTelescope(world, c.telescope, c.handwheel, input.telescope!, active);
  if (c.cardan) checkCardan(world, v.chassis, upper, c.cardan, active);
  if (
    rack.mimic?.joint !== c.pinionJoint ||
    rack.mimic.multiplier !== c.ratio / (v.rack!.pitman?.lever ?? 1) ||
    rack.motor ||
    rack.servo ||
    pinion?.type !== 'hinge' ||
    pinion.bodyA !== v.chassis ||
    pinion.bodyB !== c.pinion ||
    pinion.servo ||
    hand?.type !== 'hinge' ||
    hand.bodyA !== v.chassis ||
    hand.bodyB !== upper ||
    !hand.servo ||
    spring?.type !== 'generic' ||
    spring.bodyA !== (c.cardan?.output ?? upper) ||
    spring.bodyB !== c.pinion ||
    spring.continuousAxis !== 'AngX' ||
    spring.lockedAxes !== 0 ||
    bar?.limits ||
    bar?.motor?.target !== 0 ||
    bar.motor.stiffness !== input.stiffness ||
    bar.motor.damping !== input.damping ||
    bar.motor.speed !== undefined ||
    bar.motor.model === 'acceleration' ||
    bar.motor.maxEffort !== Number.MAX_VALUE ||
    getBodyType(world, c.handwheel) !== 'dynamic' ||
    getBodyType(world, c.pinion) !== 'dynamic'
  )
    throw new RangeError('steering column missing, detached or modified');
  if (active && (!isBodyEnabled(world, c.handwheel) || !isBodyEnabled(world, c.pinion)))
    throw new RangeError('disabled steering column');
}

export function commandColumn(world: World, v: Vehicle, c: VehicleSteeringColumn, target: number) {
  const drive = getJoint(world, c.driverJoint)!.servo!;
  const angle = target / c.ratio;
  const config = v.options.suspension!.steering!.column!;
  const a = config.assist;
  if (a) {
    const speed = dot(
      getLinearVelocity(world, v.chassis),
      directionToWorld(bodyPose(world, v.chassis), [0, 0, 1])
    );
    const twist = -getJointAxisCoordinate(world, c.torsionJoint, 'AngX').position;
    // Use the incoming twist as the steering sensor and hold the command until
    // the next sample. The joint drive also reacts on the moving chassis.
    const torque = Math.min(
      a.maxTorque,
      (Math.abs(twist) * config.stiffness * a.gain) / (1 + (speed / a.fadeSpeed) ** 2)
    );
    const motor = getJoint(world, c.pinionJoint)!.motor;
    const command = Math.sign(twist) * a.speed;
    if (torque > 0 && (motor?.speed !== command || motor.maxEffort !== torque))
      setJointMotor(world, c.pinionJoint, command, torque);
    else if (torque === 0 && motor) setJointMotor(world, c.pinionJoint);
  }
  if (drive.target !== angle)
    setJointServo(world, c.driverJoint, angle, drive.stiffness, drive.damping, drive.maxEffort);
}

export function columnState(
  world: World,
  v: Vehicle,
  c: VehicleSteeringColumn,
  position: number,
  pinionAngle: number
): VehicleColumnState {
  const config = v.options.suspension!.steering!.column!;
  const hand = getJointCoordinate(world, c.driverJoint);
  const axis = directionToWorld(bodyPose(world, v.chassis), [0, 0, Math.sign(c.ratio)]);
  const motor = (h: JointHandle) => dot(axis, getJointReaction(world, h, 'motor').torque);
  const bar = getJointAxisCoordinate(world, c.torsionJoint, 'AngX');
  const { cardan, telescope, ...column } = c;
  const upper = telescope?.sleeve ?? c.handwheel;
  return {
    ...column,
    ...(cardan && { cardan: cardanState(world, upper, Math.sign(c.ratio), cardan) }),
    ...(telescope && { telescope: telescopeState(world, telescope, Math.sign(c.ratio)) }),
    target: getJoint(world, c.driverJoint)!.servo!.target,
    angle: hand.position,
    speed: hand.speed,
    twist: -bar.position,
    twistSpeed: -bar.speed,
    driverTorque: c.cardan
      ? dot(
          directionToWorld(bodyPose(world, upper), [0, 0, Math.sign(c.ratio)]),
          getJointReaction(world, c.driverJoint, 'motor').torque
        )
      : motor(c.driverJoint),
    assistTorque: motor(c.pinionJoint),
    barTorque: motor(c.torsionJoint),
    energy: 0.5 * config.stiffness * bar.position ** 2,
    dampingPower: config.damping * bar.speed ** 2,
    meshError: position - c.ratio * pinionAngle,
  };
}

/** Include any off-axis shaft inertias in lifecycle and terrain filtering. */
export function columnBodies(c: VehicleSteeringColumn) {
  const list = [c.pinion, c.handwheel];
  if (c.telescope) list.push(c.telescope.sleeve);
  if (c.cardan) list.push(c.cardan.output);
  if (c.cardan?.intermediate) list.push(c.cardan.intermediate.shaft);
  return list;
}
