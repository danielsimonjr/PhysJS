/** Independent rear semi-trailing arms, with wheel spin kept in the tyre model. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  directionToLocal,
  directionToWorld,
  pointToWorld,
  type Pose,
} from './collision/pose';
import { add, cross, dot, length, scale, sub, unit, type Vec } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { addJoint, getJoint, getJointCoordinate, getJointReaction } from './joints/joints';
import { attachStops, checkedStops, type VehicleSuspensionStops } from './vehicle-stops';
import { addBody, getAngularVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';

/** All points are offsets from the initial rear hub in metres, in
 * [outboard, up, forward] order. Geometry is mirrored across the vehicle. */
export interface VehicleTrailingArmOptions {
  /** Two chassis hardpoints defining the pivot line. */
  readonly inner: Vec;
  readonly outer: Vec;
  /** Arm centre of mass, mass (kg) and principal moments at the centre in initial chassis axes (kg m²). */
  readonly center: Vec;
  readonly mass: number;
  readonly inertia: Vec;
  /** Axial coilover between chassis mount and arm pickup. */
  readonly shock: {
    readonly mount: Vec;
    readonly pickup: Vec;
    /** Unloaded length (m), stiffness (N/m) and damping (N s/m). */
    readonly restLength: number;
    readonly stiffness: number;
    readonly damping: number;
    readonly stops?: VehicleSuspensionStops;
  };
}

export interface VehicleTrailingArm {
  readonly body: BodyHandle;
  /** Chassis to arm revolute joint. */
  readonly pivot: JointHandle;
  /** Fixed attachment from the arm to the non-spinning wheel carrier. */
  readonly carrier: JointHandle;
}

export interface VehicleTrailingArmState {
  /** Hinge displacement and speed, positive for compression at assembly (rad, rad/s). */
  readonly angle: number;
  readonly speed: number;
  /** World arm centre, hinge axis and carrier +X axis. */
  readonly center: Vec;
  readonly axis: Vec;
  readonly axle: Vec;
  /** Bearing tilt and projected wheel heading relative to the chassis (rad), before tyre camber. */
  readonly camber: number;
  readonly heading: number;
  /** Anchor residuals at the pivot and carrier (m). */
  readonly pivotGap: number;
  readonly carrierGap: number;
  /** Last world-space reactions on the arm at the pivot and on the carrier at the hub. */
  readonly pivotForce: Vec;
  readonly pivotTorque: Vec;
  readonly carrierForce: Vec;
  readonly carrierTorque: Vec;
}

export function checkedTrailingArm(input: VehicleTrailingArmOptions) {
  fields('rear trailing arm', input, ['inner', 'outer', 'center', 'mass', 'inertia', 'shock']);
  const point = (name: string, value: Vec) => Object.freeze(vector(name, value));
  const inner = point('inner pivot', input.inner),
    outer = point('outer pivot', input.outer);
  const pivot = scale(add(inner, outer), 0.5);
  const axis = unit(sub(outer, inner), 1e-8);
  if (
    !axis ||
    inner[0]! >= outer[0]! ||
    !(Math.min(inner[2]!, outer[2]!) > 0) ||
    !(cross(pivot, axis)[1]! > 1e-6)
  )
    throw new RangeError(
      'rear arm requires a forward, outward pivot line with positive bump leverage'
    );
  const s = input.shock;
  fields('rear arm shock', s, ['mount', 'pickup', 'restLength', 'stiffness', 'damping', 'stops']);
  const mount = point('shock mount', s.mount),
    pickup = point('shock pickup', s.pickup);
  const along = unit(sub(mount, pickup), 1e-8);
  if (!along || !(along[1]! > 0) || !(dot(cross(axis, sub(pickup, pivot)), along) > 1e-6))
    throw new RangeError('rear shock must shorten under bump at the assembly pose');
  return Object.freeze({
    inner,
    outer,
    center: point('rear arm center', input.center),
    mass: scalar('rear arm mass', input.mass),
    inertia: Object.freeze(
      readValue('rear arm inertia', input.inertia, { components: 3, rule: 'positive' })
    ),
    shock: Object.freeze({
      mount,
      pickup,
      restLength: scalar('rear shock rest length', s.restLength),
      stiffness: scalar('rear shock stiffness', s.stiffness),
      damping: scalar('rear shock damping', s.damping, 'nonNegative'),
      ...(s.stops !== undefined && { stops: checkedStops(s.stops) }),
    }),
  });
}

export function mountTrailingArm(
  world: World,
  chassis: BodyHandle,
  carrier: BodyHandle,
  pose: Pose,
  hub: Vec,
  options: VehicleTrailingArmOptions
) {
  const side = Math.sign(hub[0]!);
  const offset = (p: Vec) => [side * p[0]!, p[1]!, p[2]!];
  const point = (p: Vec) => pointToWorld(pose, add(hub, offset(p)));
  const eye = point(scale(add(options.inner, options.outer), 0.5));
  // The left reflection also reverses the sign of an axial vector.
  const axis = directionToWorld(
    pose,
    scale(unit(offset(sub(options.outer, options.inner)))!, side)
  );
  const center = point(options.center);
  const body = addBody(world, {
    type: 'dynamic',
    mass: options.mass,
    inertia: options.inertia,
    position: center,
    rotation: pose.rotation,
    enabled: isBodyEnabled(world, chassis),
    linearVelocity: velocityAtPoint(world, chassis, center),
    angularVelocity: getAngularVelocity(world, chassis),
  });
  const pivot = addJoint(world, { type: 'hinge', bodyA: chassis, bodyB: body, axis, anchorA: eye });
  const fixed = addJoint(world, {
    type: 'fixed',
    bodyA: body,
    bodyB: carrier,
    anchorA: pointToWorld(pose, hub),
  });
  const s = options.shock;
  const shock = addJoint(world, {
    type: 'distance',
    bodyA: chassis,
    bodyB: body,
    anchorA: point(s.mount),
    anchorB: point(s.pickup),
    motorTarget: s.restLength,
    motorStiffness: s.stiffness,
    motorDamping: s.damping,
    maxMotorForce: Number.MAX_VALUE,
  });
  attachStops(world, shock, s.stops);
  return { trailingArm: Object.freeze({ body, pivot, carrier: fixed }), shock };
}

export function checkTrailingArm(
  world: World,
  chassis: BodyHandle,
  hub: BodyHandle,
  arm: VehicleTrailingArm,
  shock: JointHandle | undefined,
  active: boolean
) {
  const p = getJoint(world, arm.pivot),
    c = getJoint(world, arm.carrier),
    d = shock === undefined ? undefined : getJoint(world, shock);
  if (
    p?.type !== 'hinge' ||
    p.bodyA !== chassis ||
    p.bodyB !== arm.body ||
    c?.type !== 'fixed' ||
    c.bodyA !== arm.body ||
    c.bodyB !== hub ||
    d?.type !== 'distance' ||
    d.bodyA !== chassis ||
    d.bodyB !== arm.body ||
    !d.servo ||
    d.axisSpring ||
    d.limits ||
    getBodyType(world, arm.body) !== 'dynamic'
  )
    throw new RangeError('rear trailing arm is missing or detached');
  if (active && !isBodyEnabled(world, arm.body)) throw new RangeError('disabled rear trailing arm');
}

export function trailingHeading(pose: Pose, upright: Pose) {
  const x = directionToLocal(pose, directionToWorld(upright, [1, 0, 0]));
  return Math.atan2(-x[2]!, x[0]!);
}

export function trailingState(
  world: World,
  pose: Pose,
  hub: BodyHandle,
  arm: VehicleTrailingArm
): VehicleTrailingArmState {
  const p = getJoint(world, arm.pivot)!,
    c = getJoint(world, arm.carrier)!;
  const { position, speed } = getJointCoordinate(world, arm.pivot);
  const frame = bodyPose(world, arm.body),
    upright = bodyPose(world, hub);
  const axle = directionToWorld(upright, [1, 0, 0]);
  const pr = getJointReaction(world, arm.pivot),
    cr = getJointReaction(world, arm.carrier);
  return {
    angle: position,
    speed,
    center: frame.position,
    axis: directionToWorld(pose, p.localAxisA),
    axle,
    camber: Math.asin(Math.max(-1, Math.min(1, directionToLocal(pose, axle)[1]!))),
    heading: trailingHeading(pose, upright),
    pivotGap: length(sub(pointToWorld(frame, p.localAnchorB), pointToWorld(pose, p.localAnchorA))),
    carrierGap: length(
      sub(pointToWorld(upright, c.localAnchorB), pointToWorld(frame, c.localAnchorA))
    ),
    pivotForce: pr.force,
    pivotTorque: pr.torque,
    carrierForce: cr.force,
    carrierTorque: cr.torque,
  };
}
