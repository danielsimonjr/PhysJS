/** Unsprung carriers and suspension readback for the four-wheel driveline. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { dot, scale, sub, unit } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { addJoint, getJoint, getJointCoordinate, getJointReaction } from './joints/joints';
import type { Vehicle, VehicleOptions } from './vehicle';
import {
  addBody,
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  getPosition,
  isBodyEnabled,
  removeBody,
  setBodyEnabled,
} from './world/bodies';
import { restore, snapshot } from './world/snapshot';
import { readValue } from './world/validate';

/** A chassis-local prismatic strut per wheel. The chassis mass excludes the four carriers. */
export interface VehicleSuspensionOptions {
  /** Mass per carrier including the wheel and upright, kg. */
  readonly unsprungMass: number;
  /** Carrier principal moments about the chassis axes in kg m². Wheel spin remains separate. */
  readonly inertia: readonly number[];
  /** Normal tyre damping in N s/m, separate from the suspension damper. Defaults to zero. */
  readonly tireDamping?: number;
  /** Initial distance below the mount in m. Defaults to restLength. */
  readonly initialLength?: number;
  /** Minimum and maximum strut length in m. Defaults to [0, restLength]. */
  readonly limits?: readonly number[];
}

/** Live rigid-body and joint handles, owned by the world. */
export interface VehicleStrut {
  readonly body: BodyHandle;
  readonly joint: JointHandle;
}

/** Geometry now and reaction on the carrier from the last rigid solve. */
export interface VehicleSuspensionState extends VehicleStrut {
  readonly center: readonly number[];
  readonly velocity: readonly number[];
  /** Strut length (m) and signed extension rate (m/s). */
  readonly length: number;
  readonly speed: number;
  /** Positive when shorter than the unloaded spring. */
  readonly compression: number;
  /** Spring plus damper and end-stop forces in N, positive away from chassis. */
  readonly springForce: number;
  readonly stopForce: number;
  /** Total guide force, including transverse loads, in world axes. */
  readonly force: readonly number[];
}

export function checkedSuspension(input: VehicleSuspensionOptions, restLength: number) {
  fields('vehicle suspension', input, [
    'unsprungMass',
    'inertia',
    'tireDamping',
    'initialLength',
    'limits',
  ]);
  const inertia = Object.freeze(
    readValue('carrier inertia', input.inertia, { components: 3, rule: 'positive' })
  );
  const limits = Object.freeze(
    readValue('strut limits', input.limits === undefined ? [0, restLength] : input.limits, {
      components: 2,
      rule: 'nonNegative',
    })
  );
  const initialLength = scalar(
    'strut length',
    input.initialLength === undefined ? restLength : input.initialLength,
    'nonNegative'
  );
  if (limits[0]! >= limits[1]! || initialLength < limits[0]! || initialLength > limits[1]!)
    throw new RangeError('initial strut length must be inside increasing limits');
  return Object.freeze({
    unsprungMass: scalar('unsprung mass', input.unsprungMass),
    tireDamping: scalar(
      'tire damping',
      input.tireDamping === undefined ? 0 : input.tireDamping,
      'nonNegative'
    ),
    inertia,
    initialLength,
    limits,
  });
}

export function mountStruts(
  world: World,
  chassis: BodyHandle,
  o: VehicleOptions,
  s: ReturnType<typeof checkedSuspension>
): readonly VehicleStrut[] {
  const pose = bodyPose(world, chassis);
  const axis = directionToWorld(pose, [0, -1, 0]);
  const angularVelocity = getAngularVelocity(world, chassis);
  const enabled = isBodyEnabled(world, chassis);
  const saved = snapshot(world);
  try {
    return Object.freeze(
      Array.from({ length: 4 }, (_, i) => {
        const x = ((i % 2 === 0 ? -1 : 1) * o.track) / 2,
          z = ((i < 2 ? 1 : -1) * o.wheelbase) / 2;
        const position = pointToWorld(pose, [x, o.anchorY - s.initialLength, z]);
        const body = addBody(world, {
          type: 'dynamic',
          mass: s.unsprungMass,
          inertia: s.inertia,
          position,
          rotation: pose.rotation,
          enabled,
          linearVelocity: velocityAtPoint(world, chassis, position),
          angularVelocity,
        });
        // A force-based position drive is an implicit spring-damper. Lock the
        // carrier frame to the chassis. Spin is already integrated by the tire.
        const joint = addJoint(world, {
          type: 'prismatic',
          bodyA: chassis,
          bodyB: body,
          axis,
          anchorA: pointToWorld(pose, [x, o.anchorY, z]),
          anchorB: position,
          limits: s.limits,
          motorTarget: o.restLength,
          motorStiffness: o.stiffness,
          motorDamping: o.damping,
          maxMotorForce: Number.MAX_VALUE,
        });
        return Object.freeze({ body, joint });
      })
    );
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}

/** Reject removed, reused or detached carriers before a load or checkpoint. */
export function checkStruts(world: World, vehicle: Vehicle, active = false) {
  if (!vehicle.struts) return;
  for (const { body, joint } of vehicle.struts) {
    const record = getJoint(world, joint);
    if (
      record?.type !== 'prismatic' ||
      record.bodyA !== vehicle.chassis ||
      record.bodyB !== body ||
      !record.servo ||
      getBodyType(world, body) !== 'dynamic'
    )
      throw new RangeError('vehicle strut is missing or detached');
    if (active && !isBodyEnabled(world, body)) throw new RangeError('disabled vehicle carrier');
  }
}

/** Read four suspension states in the same order as applyVehicle(). */
export function getVehicleSuspensionState(
  world: World,
  vehicle: Vehicle
): VehicleSuspensionState[] {
  if (!vehicle.struts) throw new RangeError('vehicle has no unsprung carriers');
  checkStruts(world, vehicle);
  const pose = bodyPose(world, vehicle.chassis);
  return vehicle.struts.map(({ body, joint }) => {
    const { position, speed } = getJointCoordinate(world, joint);
    const record = getJoint(world, joint)!;
    const axis = directionToWorld(pose, record.localAxisA);
    const { force } = getJointReaction(world, joint);
    const spring = getJointReaction(world, joint, 'motor').force;
    // The last solve may precede a chassis rotation. Its purely axial spring
    // reaction retains the direction used when applying the impulse.
    const n = unit(spring, 1e-12);
    const direction = n ? (dot(n, axis) < 0 ? scale(n, -1) : n) : axis;
    return {
      body,
      joint,
      center: getPosition(world, body),
      velocity: getLinearVelocity(world, body),
      length: position,
      speed,
      compression: record.servo!.target - position,
      springForce: dot(spring, direction),
      stopForce: dot(sub(force, spring), direction),
      force,
    };
  });
}

/** Pause or resume the chassis and all attached suspension carriers together. */
export function setVehicleEnabled(world: World, vehicle: Vehicle, enabled: boolean) {
  checkStruts(world, vehicle);
  setBodyEnabled(world, vehicle.chassis, enabled);
  for (const strut of vehicle.struts ?? []) setBodyEnabled(world, strut.body, enabled);
}

/** Retire the controller's four suspension bodies and their joints, keeping the chassis. */
export function detachVehicleSuspension(world: World, vehicle: Vehicle) {
  if (!vehicle.struts) throw new RangeError('vehicle has no unsprung carriers');
  checkStruts(world, vehicle);
  for (const strut of vehicle.struts) removeBody(world, strut.body);
}
