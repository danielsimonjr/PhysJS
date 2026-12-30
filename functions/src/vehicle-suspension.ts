/** Unsprung carriers and suspension readback for the four-wheel driveline. */
import {
  JointAxesMask,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, dot, length, scale, sub, unit } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointAxisCoordinate,
  getJointCoordinate,
  getJointReaction,
} from './joints/joints';
import {
  checkedWishbone,
  checkWishbone,
  mountWishbone,
  wishboneState,
  type VehicleWishboneOptions,
  type VehicleWishbone,
  type VehicleWishboneState,
} from './vehicle-wishbone';
import {
  barState,
  checkedAxles,
  checkAxles,
  mountAxles,
  shockState,
  type VehicleAntiRollArm,
  type VehicleAntiRollOptions,
  type VehicleAxles,
  type VehicleAntiRollState,
  type VehicleShockOptions,
  type VehicleShockState,
} from './vehicle-axle';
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

/** One sprung carrier per wheel. The chassis mass excludes carriers and any arms. */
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
  /** Two physical control arms and an upright in place of a sliding guide. */
  readonly wishbone?: VehicleWishboneOptions;
  /** Replace the guided spring by an axial spring-damper between two physical eyes. */
  readonly shock?: VehicleShockOptions;
  /** Independent settings for the front and rear torsion bars. */
  readonly antiRoll?: VehicleAxles<VehicleAntiRollOptions>;
}

/** Live rigid-body and joint handles, owned by the world. */
export interface VehicleStrut {
  readonly body: BodyHandle;
  readonly joint: JointHandle;
  readonly wishbone?: VehicleWishbone;
  /** Optional axial spring-damper joint, separate from the travel guide. */
  readonly shock?: JointHandle;
  readonly antiRoll?: VehicleAntiRollArm;
}

/** Geometry now and reaction on the carrier from the last rigid solve. */
export interface VehicleSuspensionState extends VehicleStrut {
  readonly center: readonly number[];
  readonly velocity: readonly number[];
  /** Strut length (m) and signed extension rate (m/s). */
  readonly length: number;
  readonly speed: number;
  /** Guided spring target (or nominal travel reference with a shock) minus hub length, m. */
  readonly compression: number;
  /** Spring plus damper thrust along its own axis, positive in compression (N). */
  readonly springForce: number;
  /** End-stop force along the guide, positive away from chassis (N). */
  readonly stopForce: number;
  /** Total suspension force on the carrier, including direct pickups, in world axes (N). */
  readonly force: readonly number[];
  /** Link deflections and loads for an optional double-wishbone assembly. */
  readonly linkage?: VehicleWishboneState;
  /** Offset spring-damper kinematics and reaction, if configured. */
  readonly damper?: VehicleShockState;
}

export function checkedSuspension(input: VehicleSuspensionOptions, restLength: number) {
  fields('vehicle suspension', input, [
    'unsprungMass',
    'inertia',
    'tireDamping',
    'initialLength',
    'limits',
    'wishbone',
    'shock',
    'antiRoll',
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
    ...(input.wishbone !== undefined && { wishbone: checkedWishbone(input.wishbone) }),
    ...checkedAxles(input),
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
    const struts: VehicleStrut[] = Array.from({ length: 4 }, (_, i) => {
      const x = ((i % 2 === 0 ? -1 : 1) * o.track) / 2,
        z = ((i < 2 ? 1 : -1) * o.wheelbase) / 2;
      const localHub = [x, o.anchorY - s.initialLength, z];
      const position = pointToWorld(pose, localHub);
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
      if (s.wishbone) {
        // The two outer balls locate the upright. Remove its remaining
        // steering freedom. The vertical stops remain even with an offset shock.
        const joint = addJoint(world, {
          type: 'generic',
          bodyA: chassis,
          bodyB: body,
          axis,
          secondaryAxis: directionToWorld(pose, [0, 0, 1]),
          anchorA: pointToWorld(pose, [x, o.anchorY, z]),
          anchorB: position,
          lockedAxes: JointAxesMask.AngX,
          axisControls: {
            LinX: {
              limits: s.limits,
              ...(!s.shock && {
                motor: {
                  target: o.restLength,
                  stiffness: o.stiffness,
                  damping: o.damping,
                  maxEffort: Number.MAX_VALUE,
                },
              }),
            },
          },
        });
        const wishbone = mountWishbone(world, chassis, body, pose, localHub, s.wishbone);
        return Object.freeze({ body, joint, wishbone });
      }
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
        ...(!s.shock && {
          motorTarget: o.restLength,
          motorStiffness: o.stiffness,
          motorDamping: o.damping,
          maxMotorForce: Number.MAX_VALUE,
        }),
      });
      return Object.freeze({ body, joint });
    });
    mountAxles(world, chassis, pose, o, s, struts);
    return Object.freeze(struts);
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}

/** Reject removed, reused or detached carriers before a load or checkpoint. */
export function checkStruts(world: World, vehicle: Vehicle, active = false) {
  if (!vehicle.struts) return;
  checkAxles(world, vehicle.chassis, vehicle.options.suspension!, vehicle.struts, active);
  for (const { body, joint, wishbone } of vehicle.struts) {
    const record = getJoint(world, joint);
    const drive = wishbone ? record?.axisControls?.LinX?.motor : record?.servo;
    if (
      record?.type !== (wishbone ? 'generic' : 'prismatic') ||
      record.bodyA !== vehicle.chassis ||
      record.bodyB !== body ||
      (vehicle.options.suspension?.shock ? drive || record.motor : drive?.target === undefined) ||
      getBodyType(world, body) !== 'dynamic'
    )
      throw new RangeError('vehicle strut is missing or detached');
    if (wishbone)
      checkWishbone(
        world,
        vehicle.chassis,
        body,
        wishbone,
        !!vehicle.options.suspension?.wishbone?.bushing,
        active
      );
    if (active && !isBodyEnabled(world, body)) throw new RangeError('disabled vehicle carrier');
  }
}

/** Current motor setpoint, including edits made after assembly. */
export function strutTarget(world: World, strut: VehicleStrut, restLength: number) {
  if (strut.shock !== undefined) return restLength;
  const record = getJoint(world, strut.joint)!;
  return strut.wishbone ? record.axisControls!.LinX!.motor!.target! : record.servo!.target;
}

/** Read four suspension states in the same order as applyVehicle(). */
export function getVehicleSuspensionState(
  world: World,
  vehicle: Vehicle
): VehicleSuspensionState[] {
  if (!vehicle.struts) throw new RangeError('vehicle has no unsprung carriers');
  checkStruts(world, vehicle);
  const pose = bodyPose(world, vehicle.chassis);
  return vehicle.struts.map((strut) => {
    const { body, joint, wishbone } = strut;
    const linkage = wishbone ? wishboneState(world, pose, body, wishbone) : undefined;
    const { position, speed } = wishbone
      ? getJointAxisCoordinate(world, joint, 'LinX')
      : getJointCoordinate(world, joint);
    const record = getJoint(world, joint)!;
    const axis = directionToWorld(pose, record.localAxisA);
    const { force } = getJointReaction(world, joint);
    const spring = getJointReaction(world, joint, 'motor').force;
    const damper = strut.shock !== undefined ? shockState(world, strut.shock, speed) : undefined;
    const shockAxis = damper && unit(sub(damper.pickup, damper.mount));
    let total = linkage ? add(force, add(linkage.upper.ballForce, linkage.lower.ballForce)) : force;
    if (damper && getJoint(world, strut.shock!)!.bodyB === body) total = add(total, damper.force);
    const link = strut.antiRoll?.link;
    if (link !== undefined && getJoint(world, link)!.bodyB === body)
      total = add(total, getJointReaction(world, link).force);
    // The last solve may precede a chassis rotation. Its purely axial spring
    // reaction retains the direction used when applying the impulse.
    const n = unit(spring, 1e-12);
    const direction = n ? (dot(n, axis) < 0 ? scale(n, -1) : n) : axis;
    return {
      ...strut,
      center: getPosition(world, body),
      velocity: getLinearVelocity(world, body),
      length: position,
      speed,
      compression: strutTarget(world, strut, vehicle.options.restLength) - position,
      springForce:
        damper && shockAxis
          ? Math.sign(dot(damper.force, shockAxis)) * length(damper.force)
          : dot(spring, direction),
      stopForce: dot(sub(force, spring), direction),
      force: total,
      ...(damper && { damper }),
      ...(linkage && { linkage }),
    };
  });
}

/** Read the installed axle bars once each, with world reactions and energy. */
export function getVehicleAntiRollState(
  world: World,
  vehicle: Vehicle
): VehicleAxles<VehicleAntiRollState> {
  checkStruts(world, vehicle);
  const struts = vehicle.struts;
  if (!struts) return {};
  const pose = bodyPose(world, vehicle.chassis);
  return {
    ...(struts[0]!.antiRoll && {
      front: barState(world, pose, struts[0]!.antiRoll, struts[1]!.antiRoll!),
    }),
    ...(struts[2]!.antiRoll && {
      rear: barState(world, pose, struts[2]!.antiRoll, struts[3]!.antiRoll!),
    }),
  };
}

export function suspensionBodies({ body, wishbone, antiRoll }: VehicleStrut) {
  const bodies = wishbone ? [body, wishbone.upper.body, wishbone.lower.body] : [body];
  if (antiRoll) bodies.push(antiRoll.body);
  return bodies;
}

/** Pause or resume the chassis and all attached suspension carriers together. */
export function setVehicleEnabled(world: World, vehicle: Vehicle, enabled: boolean) {
  checkStruts(world, vehicle);
  setBodyEnabled(world, vehicle.chassis, enabled);
  for (const strut of vehicle.struts ?? [])
    for (const body of suspensionBodies(strut)) setBodyEnabled(world, body, enabled);
}

/** Retire the controller's suspension bodies and their joints, keeping the chassis. */
export function detachVehicleSuspension(world: World, vehicle: Vehicle) {
  if (!vehicle.struts) throw new RangeError('vehicle has no unsprung carriers');
  checkStruts(world, vehicle);
  for (const strut of vehicle.struts)
    for (const body of suspensionBodies(strut)) removeBody(world, body);
}
