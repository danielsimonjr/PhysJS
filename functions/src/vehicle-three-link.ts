/** Beam carried by an upper triangular arm and two lower longitudinal links. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  directionToLocal,
  directionToWorld,
  pointToWorld,
  type Pose,
} from './collision/pose';
import { add, length, scale, sub, unit, type Vec } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { addJoint, getJoint, getJointReaction } from './joints/joints';
import {
  axleTubeState,
  checkedLeafAxle,
  checkAxleTube,
  mountAxleTube,
  type VehicleLeafAxleOptions,
  type VehicleLeafAxleState,
} from './vehicle-leaf';
import { trailingHeading } from './vehicle-trailing';
import type { VehicleOptions } from './vehicle';
import {
  addBody,
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  isBodyEnabled,
} from './world/bodies';
import { readValue } from './world/validate';

export interface VehicleAxleLinkOptions {
  /** Joint centres in metres [up, forward] from the nominal axle line. */
  readonly chassis: Vec;
  readonly axle: Vec;
  /** Mass in kg and principal moments in kg m² at the midpoint, in initial chassis axes. */
  readonly mass: number;
  readonly inertia: Vec;
}

/** Rear solid axle located by three inertial links, with two sprung seats. */
export interface VehicleThreeLinkAxleOptions extends VehicleLeafAxleOptions {
  /** Full lateral spacing of lower links, in m. */
  readonly linkTrack: number;
  /** Shared upper member with a transverse chassis hinge. */
  readonly triangle: VehicleAxleLinkOptions;
  /** One lower member with a universal joint at the chassis. Mirrored on each side. */
  readonly lower: VehicleAxleLinkOptions;
}

export interface VehicleAxleLink {
  readonly body: BodyHandle;
  readonly pivot: JointHandle;
  readonly ball: JointHandle;
}

export interface VehicleThreeLinkAxle {
  /** The tube and upper arm are shared across both sides. */
  readonly body: BodyHandle;
  readonly triangle: VehicleAxleLink;
  readonly lower: VehicleAxleLink;
  readonly carrier: JointHandle;
}

export interface VehicleAxleLinkState {
  /** Centre of mass, velocity and attachment points in world coordinates. */
  readonly center: Vec;
  readonly velocity: Vec;
  readonly pivot: Vec;
  readonly ball: Vec;
  readonly pivotGap: number;
  readonly ballGap: number;
  /** Last pivot wrench on the arm and ball force on the tube, in world axes. */
  readonly pivotForce: Vec;
  readonly pivotTorque: Vec;
  readonly ballForce: Vec;
}

export interface VehicleThreeLinkAxleState extends Pick<
  VehicleLeafAxleState,
  'center' | 'velocity' | 'axle' | 'carrierGap' | 'carrierForce' | 'carrierTorque'
> {
  /** World +Z direction of the tube and its angular velocity (rad/s). */
  readonly forward: Vec;
  readonly angularVelocity: Vec;
  /** Bearing tilt and projected rolling heading in radians, before tyre alignment. */
  readonly camber: number;
  readonly heading: number;
  readonly triangle: VehicleAxleLinkState;
  readonly lower: VehicleAxleLinkState;
}

function checkedLink(s: VehicleAxleLinkOptions) {
  fields('axle link', s, ['chassis', 'axle', 'mass', 'inertia']);
  const point = (p: Vec) =>
    Object.freeze(readValue('link hardpoint', p, { components: 2, rule: 'finite' }));
  const chassis = point(s.chassis),
    axle = point(s.axle);
  const span = chassis[1]! - axle[1]!;
  if (!(span > 1e-6) || !Number.isFinite(span))
    throw new RangeError('link chassis pivot must lie forward of axle joint');
  return Object.freeze({
    chassis,
    axle,
    mass: scalar('link mass', s.mass),
    inertia: Object.freeze(
      readValue('link inertia', s.inertia, { components: 3, rule: 'positive' })
    ),
  });
}

function slope(link: VehicleAxleLinkOptions) {
  return (link.chassis[0]! - link.axle[0]!) / (link.chassis[1]! - link.axle[1]!);
}

export function checkedThreeLinkAxle(
  a: VehicleThreeLinkAxleOptions,
  track: number,
  initialLength: number
) {
  const beam = checkedLeafAxle(a, track, initialLength, ['triangle', 'lower', 'linkTrack']);
  const linkTrack = scalar('lower link spacing', a.linkTrack);
  if (linkTrack < 1e-6 || linkTrack > track)
    throw new RangeError('lower links must be separated and fit within track');
  const triangle = checkedLink(a.triangle),
    lower = checkedLink(a.lower);
  // The two longitudinal length constraints must independently determine
  // pitch and longitudinal translation at the initial heave and roll.
  const height = (s: VehicleAxleLinkOptions) => s.axle[0]! - slope(s) * s.axle[1]!;
  const lever = height(triangle) - height(lower);
  if (!(triangle.axle[0]! > lower.axle[0]!) || !Number.isFinite(lever) || Math.abs(lever) < 1e-6)
    throw new RangeError('singular or inverted three-link axle geometry');
  return Object.freeze({ ...beam, linkTrack, triangle, lower });
}

export function mountThreeLinkAxle(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  o: VehicleOptions,
  initialLength: number,
  a: VehicleThreeLinkAxleOptions
) {
  const { body, sideAssembly } = mountAxleTube(world, chassis, pose, o, initialLength, a);
  const lateral = directionToWorld(pose, [1, 0, 0]);
  const attach = (s: VehicleAxleLinkOptions, x: number) => {
    const point = (p: Vec) =>
      pointToWorld(pose, [x, o.anchorY - initialLength + p[0]!, -o.wheelbase / 2 + p[1]!]);
    const eye = point(s.chassis),
      socket = point(s.axle);
    const position = scale(add(eye, socket), 0.5);
    const arm = addBody(world, {
      type: 'dynamic',
      mass: s.mass,
      inertia: s.inertia,
      rotation: pose.rotation,
      position,
      linearVelocity: velocityAtPoint(world, chassis, position),
      angularVelocity: getAngularVelocity(world, chassis),
      enabled: isBodyEnabled(world, chassis),
    });
    // The lower arm journal is lateral. Its chassis journal lies in the
    // sagittal plane normal to the arm at assembly. Keep both joints' B
    // ends on the arm so their readback uses the same wrench convention.
    const base = { bodyA: chassis, bodyB: arm, anchorA: eye };
    const pivot =
      s === a.triangle
        ? addJoint(world, { ...base, type: 'hinge', axis: lateral })
        : addJoint(world, {
            ...base,
            type: 'universal',
            axis: directionToWorld(pose, unit([0, 1, -slope(s)])!),
            secondaryAxis: lateral,
          });
    const ball = addJoint(world, { type: 'spherical', bodyA: arm, bodyB: body, anchorA: socket });
    return Object.freeze({ body: arm, pivot, ball });
  };
  const triangle = attach(a.triangle, 0);
  return (hub: BodyHandle, center: Vec, side: number) => {
    const lower = attach(a.lower, (side * a.linkTrack) / 2);
    const { carrier, shock } = sideAssembly(hub, center, side);
    return { threeLinkAxle: Object.freeze({ body, triangle, lower, carrier }), shock };
  };
}

export function checkThreeLinkAxle(
  world: World,
  chassis: BodyHandle,
  hub: BodyHandle,
  a: VehicleThreeLinkAxle,
  shock: JointHandle | undefined,
  active: boolean
) {
  checkAxleTube(world, chassis, hub, a, shock, active);
  for (const arm of [a.triangle, a.lower]) {
    const pivot = getJoint(world, arm.pivot),
      ball = getJoint(world, arm.ball);
    if (
      pivot?.type !== (arm === a.triangle ? 'hinge' : 'universal') ||
      pivot.bodyA !== chassis ||
      pivot.bodyB !== arm.body ||
      ball?.type !== 'spherical' ||
      ball.bodyA !== arm.body ||
      ball.bodyB !== a.body ||
      getBodyType(world, arm.body) !== 'dynamic'
    )
      throw new RangeError('three-link arm missing or detached');
    if (active && !isBodyEnabled(world, arm.body)) throw new RangeError('disabled three-link arm');
  }
}

export function threeLinkAxleState(
  world: World,
  pose: Pose,
  hub: BodyHandle,
  a: VehicleThreeLinkAxle
): VehicleThreeLinkAxleState {
  const tube = bodyPose(world, a.body);
  const link = (arm: VehicleAxleLink): VehicleAxleLinkState => {
    const frame = bodyPose(world, arm.body),
      p = getJoint(world, arm.pivot)!,
      b = getJoint(world, arm.ball)!;
    const pivot = pointToWorld(pose, p.localAnchorA),
      ball = pointToWorld(tube, b.localAnchorB);
    const reaction = getJointReaction(world, arm.pivot);
    return {
      center: frame.position,
      velocity: getLinearVelocity(world, arm.body),
      pivot,
      ball,
      pivotGap: length(sub(pivot, pointToWorld(frame, p.localAnchorB))),
      ballGap: length(sub(ball, pointToWorld(frame, b.localAnchorA))),
      pivotForce: reaction.force,
      pivotTorque: reaction.torque,
      ballForce: getJointReaction(world, arm.ball).force,
    };
  };
  const common = axleTubeState(world, hub, a);
  return {
    ...common,
    forward: directionToWorld(tube, [0, 0, 1]),
    angularVelocity: getAngularVelocity(world, a.body),
    camber: Math.asin(Math.max(-1, Math.min(1, directionToLocal(pose, common.axle)[1]!))),
    heading: trailingHeading(pose, tube),
    triangle: link(a.triangle),
    lower: link(a.lower),
  };
}
