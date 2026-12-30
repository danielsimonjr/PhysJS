/** Axially sliding handwheel with a keyed, rotating steering sleeve. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld } from './collision/pose';
import { dot, scale, sub, unit } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { addJoint, getJoint, getJointCoordinate, getJointReaction } from './joints/joints';
import { getBodyType, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';
import { checkedRotor, columnRotor } from './vehicle-cardan';
import type { VehicleSteeringRotor } from './vehicle-column';
import {
  attachStops,
  checkedStops,
  stopState,
  type VehicleStopState,
  type VehicleSuspensionStops,
} from './vehicle-stops';

export interface VehicleTelescopeOptions {
  /** Additional rotating sleeve. Its centre is the last chassis bearing. */
  readonly sleeve: VehicleSteeringRotor;
  /** Initial centre separation from sleeve to handwheel (m), included in column.length. */
  readonly length: number;
  /** Strictly positive minimum and maximum separations (m). */
  readonly limits: readonly number[];
  /** Axial spring and dashpot in N/m and N s/m. */
  readonly stiffness: number;
  readonly damping: number;
  /** Optional compression and extension buffers before hard travel limits. */
  readonly stops?: VehicleSuspensionStops;
}

export interface VehicleTelescope {
  readonly sleeve: BodyHandle;
  /** Prismatic spline between sleeve and sliding handwheel. */
  readonly joint: JointHandle;
}

export interface VehicleTelescopeState extends VehicleTelescope {
  /** Extension axis in world coordinates, pointing towards the driver. */
  readonly axis: readonly number[];
  /** Measured separation (m), rate (m/s) and commanded rest length (m). */
  readonly length: number;
  readonly speed: number;
  readonly target: number;
  /** Last axial force on the handwheel (N), including all travel stops. */
  readonly force: number;
  /** Axial spring and dashpot force without stops (N). */
  readonly springForce: number;
  /** Remaining force from buffers and hard stops (N). */
  readonly stopForce: number;
  readonly stops?: VehicleStopState;
  /** Spline torque on the handwheel about positive steering (N m). */
  readonly torque: number;
  /** Recoverable spring and buffer energy (J), instantaneous dashpot loss (W). */
  readonly elasticEnergy: number;
  readonly dampingPower: number;
}

export function checkedTelescope(t: VehicleTelescopeOptions, upperLength: number) {
  fields('column telescope', t, ['sleeve', 'length', 'limits', 'stiffness', 'damping', 'stops']);
  const length = scalar('telescope length', t.length);
  const limits = Object.freeze(
    readValue('telescope limits', t.limits, {
      components: 2,
      rule: 'positive',
    })
  );
  if (length >= upperLength)
    throw new RangeError('telescope must leave room for the sleeve on the upper shaft');
  if (limits[0]! >= limits[1]! || length < limits[0]! || length > limits[1]!)
    throw new RangeError('telescope length must lie within increasing limits');
  return Object.freeze({
    sleeve: checkedRotor('sleeve', t.sleeve),
    length,
    limits,
    stiffness: scalar('telescope stiffness', t.stiffness),
    damping: scalar('telescope damping', t.damping, 'nonNegative'),
    ...(t.stops !== undefined && { stops: checkedStops(t.stops, limits) }),
  });
}

export function mountTelescope(
  world: World,
  chassis: BodyHandle,
  sleeve: BodyHandle,
  rotor: VehicleSteeringRotor,
  t: VehicleTelescopeOptions
) {
  const pose = bodyPose(world, sleeve);
  // The sleeve remains fixed along the upper shaft. Sliding the wheel
  // must not translate either journal or change the installed bend.
  const handwheel = columnRotor(world, chassis, pose, rotor, [0, 0, -t.length]);
  const joint = addJoint(world, {
    type: 'prismatic',
    bodyA: sleeve,
    bodyB: handwheel,
    axis: directionToWorld(pose, [0, 0, -1]),
    anchorA: pose.position,
    anchorB: bodyPose(world, handwheel).position,
    limits: t.limits,
    motorTarget: t.length,
    motorStiffness: t.stiffness,
    motorDamping: t.damping,
    maxMotorForce: Number.MAX_VALUE,
  });
  attachStops(world, joint, t.stops);
  return { handwheel, telescope: Object.freeze({ sleeve, joint }) };
}

export function checkTelescope(
  world: World,
  t: VehicleTelescope,
  handwheel: BodyHandle,
  input: VehicleTelescopeOptions,
  active: boolean
) {
  const link = getJoint(world, t.joint);
  if (
    link?.type !== 'prismatic' ||
    link.bodyA !== t.sleeve ||
    link.bodyB !== handwheel ||
    !link.servo ||
    link.axisSpring ||
    link.servo.stiffness !== input.stiffness ||
    link.servo.damping !== input.damping ||
    link.servo.maxEffort !== Number.MAX_VALUE ||
    !link.limits ||
    link.limits[0] !== input.limits[0] ||
    link.limits[1] !== input.limits[1] ||
    link.servo.target < link.limits[0] ||
    link.servo.target > link.limits[1] ||
    getBodyType(world, t.sleeve) !== 'dynamic'
  )
    throw new RangeError('column telescope missing, detached or modified');
  if (active && !isBodyEnabled(world, t.sleeve)) throw new RangeError('disabled steering sleeve');
}

export function telescopeState(
  world: World,
  t: VehicleTelescope,
  sign: number
): VehicleTelescopeState {
  const link = getJoint(world, t.joint)!;
  const { target, stiffness, damping } = link.servo!;
  const { position, speed } = getJointCoordinate(world, t.joint);
  const axis = directionToWorld(bodyPose(world, t.sleeve), link.localAxisA);
  const { force, torque } = getJointReaction(world, t.joint);
  const spring = getJointReaction(world, t.joint, 'motor').force;
  // Reactions were accumulated in the entering frame, before the chassis rotated.
  const n = unit(spring, 1e-12);
  const direction = n ? (dot(axis, n) < 0 ? scale(n, -1) : n) : axis;
  const stops =
    link.travelStops && stopState(world, t.joint, link.travelStops, position, direction);
  return {
    ...t,
    axis,
    length: position,
    speed,
    target,
    force: dot(force, direction),
    springForce: dot(spring, direction),
    stopForce: dot(sub(force, spring), direction),
    ...(stops && { stops }),
    torque: -sign * dot(torque, direction),
    elasticEnergy: 0.5 * stiffness * (target - position) ** 2 + (stops?.elasticEnergy ?? 0),
    dampingPower: damping * speed ** 2,
  };
}
