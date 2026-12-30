/** Steerable front upright carried by a telescoping strut and one control arm. */
import {
  JointAxesMask,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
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
import {
  addJoint,
  getJoint,
  getJointCoordinate,
  getJointAxisCoordinate,
  getJointReaction,
} from './joints/joints';
import type { VehicleOptions } from './vehicle';
import { attachStops, checkedStops, type VehicleSuspensionStops } from './vehicle-stops';
import type { VehicleArm } from './vehicle-wishbone';
import { addBody, getAngularVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';

/** All points are [outboard, up, forward] in metres from the assembled hub.
 * Inertias are principal moments in initial chassis axes at the specified body centres. */
export interface VehicleMacPhersonOptions {
  /** Front and back chassis bearing centres and the outer ball. The arm centre
   * is halfway from the bearing midpoint to the ball. */
  readonly lower: {
    readonly front: Vec;
    readonly back: Vec;
    readonly ball: Vec;
    readonly mass: number;
    readonly inertia: Vec;
  };
  /** Chassis top mount and upright spring seat define the telescoping axis. */
  readonly mount: Vec;
  readonly seat: Vec;
  /** Moving sleeve mass in kg and inertia in kg m² at the assembled midpoint. */
  readonly mass: number;
  readonly inertia: Vec;
  /** Optional spring and damper overrides. Default to vehicle settings. */
  readonly restLength?: number;
  readonly stiffness?: number;
  readonly damping?: number;
  readonly stops?: VehicleSuspensionStops;
}

export interface VehicleMacPherson {
  readonly lower: VehicleArm;
  /** Upper sleeve, universal chassis joint and cylindrical guide on the upright. */
  readonly body: BodyHandle;
  readonly top: JointHandle;
  readonly guide: JointHandle;
}

export interface VehicleMacPhersonState {
  /** World mass centres and strut axis from seat to mount. */
  readonly armCenter: Vec;
  readonly sleeveCenter: Vec;
  readonly axis: Vec;
  /** Bearing tilt before tyre camber, in radians. */
  readonly camber: number;
  /** Lower arm rotation around the back-to-front axis, rad and rad/s. */
  readonly angle: number;
  readonly speed: number;
  /** Upright travel in the sleeve, positive in compression, m and m/s. */
  readonly slide: number;
  readonly slideSpeed: number;
  /** Anchor and transverse guide errors in m. */
  readonly pivotGap: number;
  readonly ballGap: number;
  readonly topGap: number;
  readonly guideGap: number;
  /** Last world reactions on arm and sleeve at the chassis. */
  readonly pivotForce: Vec;
  readonly topForce: Vec;
  /** Last world reactions on the upright, excluding the spring and tie rod. */
  readonly ballForce: Vec;
  readonly guideForce: Vec;
  readonly guideTorque: Vec;
}

function inertia(x: Vec) {
  return Object.freeze(
    readValue('front suspension inertia', x, { components: 3, rule: 'positive' })
  );
}

export function checkedMacPherson(o: VehicleMacPhersonOptions) {
  fields('MacPherson suspension', o, [
    'lower',
    'mount',
    'seat',
    'mass',
    'inertia',
    'restLength',
    'stiffness',
    'damping',
    'stops',
  ]);
  const a = o.lower;
  fields('front lower arm', a, ['front', 'back', 'ball', 'mass', 'inertia']);
  const point = (p: Vec) => Object.freeze(vector('front suspension hardpoint', p));
  const front = point(a.front),
    back = point(a.back),
    ball = point(a.ball),
    mount = point(o.mount),
    seat = point(o.seat);
  const hinge = unit(sub(front, back), 1e-6);
  const telescope = unit(sub(mount, seat), 1e-6);
  const top = unit(sub(mount, ball), 1e-6);
  if (
    !hinge ||
    hinge[2]! <= 0 ||
    !telescope ||
    telescope[1]! <= 0 ||
    !top ||
    top[1]! <= 0 ||
    !unit(cross(sub(back, seat), telescope), 1e-6) ||
    !(cross(hinge, sub(ball, back))[1]! > 1e-6) ||
    !(dot(top, telescope) > 1e-6)
  )
    throw new RangeError('singular or inverted MacPherson geometry');
  return Object.freeze({
    lower: Object.freeze({
      front,
      back,
      ball,
      mass: scalar('arm mass', a.mass),
      inertia: inertia(a.inertia),
    }),
    mount,
    seat,
    mass: scalar('sleeve mass', o.mass),
    inertia: inertia(o.inertia),
    ...(o.restLength !== undefined && { restLength: scalar('strut rest length', o.restLength) }),
    ...(o.stiffness !== undefined && { stiffness: scalar('strut stiffness', o.stiffness) }),
    ...(o.damping !== undefined && { damping: scalar('strut damping', o.damping, 'nonNegative') }),
    ...(o.stops !== undefined && { stops: checkedStops(o.stops) }),
  });
}

const mask = JointAxesMask.LinY | JointAxesMask.LinZ | JointAxesMask.AngY | JointAxesMask.AngZ;
export function mountMacPherson(
  world: World,
  chassis: BodyHandle,
  hub: BodyHandle,
  pose: Pose,
  center: Vec,
  o: VehicleOptions,
  s: VehicleMacPhersonOptions
) {
  const side = Math.sign(center[0]!);
  const point = (p: Vec) => pointToWorld(pose, add(center, [side * p[0]!, p[1]!, p[2]!]));
  const front = point(s.lower.front),
    back = point(s.lower.back),
    ball = point(s.lower.ball);
  const seat = point(s.seat),
    mount = point(s.mount);
  const midpoint = (a: Vec, b: Vec) => scale(add(a, b), 0.5);
  const body = (position: Vec, p: { mass: number; inertia: Vec }) =>
    addBody(world, {
      type: 'dynamic',
      mass: p.mass,
      inertia: p.inertia,
      position,
      rotation: pose.rotation,
      linearVelocity: velocityAtPoint(world, chassis, position),
      angularVelocity: getAngularVelocity(world, chassis),
      enabled: isBodyEnabled(world, chassis),
    });
  const fulcrum = midpoint(front, back),
    arm = body(midpoint(fulcrum, ball), s.lower),
    sleeve = body(midpoint(mount, seat), s);
  const lower = Object.freeze({
    body: arm,
    pivot: addJoint(world, {
      type: 'hinge',
      bodyA: chassis,
      bodyB: arm,
      anchorA: fulcrum,
      axis: sub(front, back),
    }),
    ball: addJoint(world, { type: 'spherical', bodyA: arm, bodyB: hub, anchorA: ball }),
  });
  // Chassis journal is the back bearing projected onto the plane normal
  // to the sliding axis. The sleeve journal completes the orthogonal pair.
  const axis = unit(sub(mount, seat))!;
  const backArm = sub(back, seat);
  const journal = unit(sub(backArm, scale(axis, dot(axis, backArm))))!;
  const top = addJoint(world, {
    type: 'universal',
    bodyA: chassis,
    bodyB: sleeve,
    anchorA: mount,
    axis: journal,
    secondaryAxis: cross(axis, journal),
  });
  const guide = addJoint(world, {
    type: 'generic',
    bodyA: sleeve,
    bodyB: hub,
    axis,
    secondaryAxis: journal,
    anchorA: seat,
    lockedAxes: mask,
  });
  const shock = addJoint(world, {
    type: 'distance',
    bodyA: chassis,
    bodyB: hub,
    anchorA: mount,
    anchorB: seat,
    motorTarget: s.restLength ?? o.restLength,
    motorStiffness: s.stiffness ?? o.stiffness,
    motorDamping: s.damping ?? o.damping,
    maxMotorForce: Number.MAX_VALUE,
  });
  attachStops(world, shock, s.stops);
  return { frontStrut: Object.freeze({ lower, body: sleeve, top, guide }), shock };
}

export function checkMacPherson(
  world: World,
  chassis: BodyHandle,
  hub: BodyHandle,
  s: VehicleMacPherson,
  shock: JointHandle | undefined,
  active: boolean
) {
  const g = getJoint(world, s.guide),
    p = getJoint(world, s.lower.pivot),
    b = getJoint(world, s.lower.ball),
    t = getJoint(world, s.top),
    d = shock === undefined ? undefined : getJoint(world, shock);
  if (
    g?.type !== 'generic' ||
    g.lockedAxes !== mask ||
    g.axisControls ||
    g.bodyA !== s.body ||
    g.bodyB !== hub ||
    p?.type !== 'hinge' ||
    p.bodyA !== chassis ||
    p.bodyB !== s.lower.body ||
    b?.type !== 'spherical' ||
    b.bodyA !== s.lower.body ||
    b.bodyB !== hub ||
    t?.type !== 'universal' ||
    t.bodyA !== chassis ||
    t.bodyB !== s.body ||
    d?.type !== 'distance' ||
    d.bodyA !== chassis ||
    d.bodyB !== hub ||
    !d.servo ||
    d.limits ||
    d.axisSpring ||
    getBodyType(world, s.body) !== 'dynamic' ||
    getBodyType(world, s.lower.body) !== 'dynamic'
  )
    throw new RangeError('MacPherson strut is missing, modified or detached');
  if (active && (!isBodyEnabled(world, s.body) || !isBodyEnabled(world, s.lower.body)))
    throw new RangeError('disabled MacPherson member');
}

export function macPhersonState(
  world: World,
  pose: Pose,
  hub: BodyHandle,
  s: VehicleMacPherson
): VehicleMacPhersonState {
  const arm = bodyPose(world, s.lower.body),
    sleeve = bodyPose(world, s.body),
    carrier = bodyPose(world, hub);
  const gap = (joint: JointHandle, a: Pose, b: Pose) => {
    const r = getJoint(world, joint)!;
    return length(sub(pointToWorld(a, r.localAnchorA), pointToWorld(b, r.localAnchorB)));
  };
  const pivot = getJointCoordinate(world, s.lower.pivot),
    slide = getJointAxisCoordinate(world, s.guide, 'LinX'),
    guide = getJointReaction(world, s.guide);
  const axle = directionToLocal(pose, directionToWorld(carrier, [1, 0, 0]));
  return {
    armCenter: arm.position,
    sleeveCenter: sleeve.position,
    axis: directionToWorld(sleeve, getJoint(world, s.guide)!.localAxisA),
    camber: Math.asin(Math.max(-1, Math.min(1, axle[1]!))),
    angle: pivot.position,
    speed: pivot.speed,
    slide: slide.position,
    slideSpeed: slide.speed,
    pivotGap: gap(s.lower.pivot, pose, arm),
    ballGap: gap(s.lower.ball, arm, carrier),
    topGap: gap(s.top, pose, sleeve),
    guideGap: Math.hypot(
      getJointAxisCoordinate(world, s.guide, 'LinY').position,
      getJointAxisCoordinate(world, s.guide, 'LinZ').position
    ),
    pivotForce: getJointReaction(world, s.lower.pivot).force,
    ballForce: getJointReaction(world, s.lower.ball).force,
    topForce: getJointReaction(world, s.top).force,
    guideForce: guide.force,
    guideTorque: guide.torque,
  };
}
