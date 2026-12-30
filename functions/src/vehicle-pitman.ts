/** Steering parallelogram with a dynamic arm and link and a massless idler. */
import {
  JointAxesMask,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  directionToWorld,
  pointToLocal,
  pointToWorld,
  type Pose,
} from './collision/pose';
import { add, length, sub, type Vec } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointAxisCoordinate,
  getJointCoordinate,
  getJointReaction,
} from './joints/joints';
import type { VehicleSteeringOptions } from './vehicle-steering';
import {
  addBody,
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  isBodyEnabled,
} from './world/bodies';
import { readValue } from './world/validate';

export interface VehiclePitmanOptions {
  /** Pivot to journal distance at both arms in m. Pivots lie forward of the link at assembly. */
  readonly lever: number;
  /** Transverse distance between parallel sector and idler axes, m. */
  readonly width: number;
  /** Side carrying the sector shaft and massive arm. Defaults to left. */
  readonly side?: 'left' | 'right';
  /** Arm mass in kg and principal inertia at its midpoint in initial chassis axes, kg m². */
  readonly mass: number;
  readonly inertia: Vec;
}

export interface VehiclePitman {
  readonly arm: BodyHandle;
  readonly lever: number;
  /** Arm to centre link universal and chassis to centre link idler constraints. */
  readonly journal: JointHandle;
  readonly idler: JointHandle;
  readonly plane: JointHandle;
}

export interface VehiclePitmanState extends VehiclePitman {
  /** Rotation and rate around chassis −Y (rad, rad/s). Positive sweeps the link to +X. */
  readonly angle: number;
  readonly speed: number;
  /** Motor or mesh torque and end stop torque on the arm, N m. */
  readonly torque: number;
  readonly stopTorque: number;
  /** Displacement of the centre link from neutral in current chassis axes (m). */
  readonly displacement: Vec;
  /** Mass centres and linear velocities in world axes. */
  readonly center: Vec;
  readonly velocity: Vec;
  readonly armCenter: Vec;
  readonly armVelocity: Vec;
  /** Reactions on the arm at the pivot, and on the link at the journal and idler, N. */
  readonly pivotForce: Vec;
  readonly journalForce: Vec;
  readonly idlerForce: Vec;
  /** Universal anchor gap, idler length error and idler displacement along +Y, m. */
  readonly journalGap: number;
  readonly idlerError: number;
  readonly heightError: number;
}

export function checkedPitman(p: VehiclePitmanOptions) {
  fields('Pitman arm', p, ['lever', 'width', 'side', 'mass', 'inertia']);
  const side = p.side === undefined ? 'left' : p.side;
  if (side !== 'left' && side !== 'right')
    throw new RangeError('expected left or right Pitman arm');
  const width = scalar('Pitman width', p.width),
    lever = scalar('Pitman lever', p.lever);
  if (width <= 1e-6 || lever <= 1e-6) throw new RangeError('coincident Pitman hardpoints');
  return Object.freeze({
    lever,
    width,
    side,
    mass: scalar('Pitman arm mass', p.mass),
    inertia: Object.freeze(
      readValue('Pitman arm inertia', p.inertia, { components: 3, rule: 'positive' })
    ),
  });
}

export function mountPitman(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  link: BodyHandle,
  center: Vec,
  stroke: number,
  a: VehicleSteeringOptions,
  p: VehiclePitmanOptions
) {
  const { lever } = p;
  const x = ((p.side === 'right' ? 1 : -1) * p.width) / 2;
  const point = (dx: number, dz: number) => pointToWorld(pose, add(center, [dx, 0, dz]));
  const position = point(x, lever / 2);
  const arm = addBody(world, {
    type: 'dynamic',
    mass: p.mass,
    inertia: p.inertia,
    position,
    rotation: pose.rotation,
    enabled: isBodyEnabled(world, chassis),
    linearVelocity: velocityAtPoint(world, chassis, position),
    angularVelocity: getAngularVelocity(world, chassis),
  });
  const axis = directionToWorld(pose, [0, -1, 0]);
  // q = lever * sector angle. Convert effort so F dq = torque d(angle).
  const joint = addJoint(world, {
    type: 'hinge',
    bodyA: chassis,
    bodyB: arm,
    anchorA: point(x, lever),
    axis,
    limits: [-stroke / lever, stroke / lever],
    ...(!a.column && {
      motorTarget: 0,
      motorStiffness: a.stiffness * lever ** 2,
      motorDamping: a.damping * lever ** 2,
      maxMotorTorque: a.maxForce * lever,
    }),
  });
  const journal = addJoint(world, {
    type: 'universal',
    bodyA: arm,
    bodyB: link,
    anchorA: point(x, 0),
    axis: directionToWorld(pose, [0, 1, 0]),
    secondaryAxis: directionToWorld(pose, [0, 0, 1]),
  });
  // A massless revolute-spherical connector puts the opposite end of
  // the link on a circle. The plane is carried by the moving chassis.
  const tip = point(-x, 0);
  const idler = addJoint(world, {
    type: 'distance',
    bodyA: chassis,
    bodyB: link,
    anchorA: point(-x, lever),
    anchorB: tip,
    restLength: lever,
  });
  const plane = addJoint(world, {
    type: 'generic',
    bodyA: chassis,
    bodyB: link,
    anchorA: tip,
    axis: directionToWorld(pose, [0, 1, 0]),
    lockedAxes: JointAxesMask.LinX,
  });
  return { joint, pitman: Object.freeze({ arm, lever, journal, idler, plane }) };
}

export function checkPitman(
  world: World,
  chassis: BodyHandle,
  link: BodyHandle,
  p: VehiclePitman,
  active: boolean
) {
  const u = getJoint(world, p.journal),
    d = getJoint(world, p.idler),
    g = getJoint(world, p.plane);
  if (
    u?.type !== 'universal' ||
    u.bodyA !== p.arm ||
    u.bodyB !== link ||
    d?.type !== 'distance' ||
    d.bodyA !== chassis ||
    d.bodyB !== link ||
    d.motor ||
    d.servo ||
    d.axisSpring ||
    d.limits ||
    d.restLength !== p.lever ||
    g?.type !== 'generic' ||
    g.bodyA !== chassis ||
    g.bodyB !== link ||
    g.axisControls ||
    g.lockedAxes !== JointAxesMask.LinX ||
    getBodyType(world, p.arm) !== 'dynamic'
  )
    throw new RangeError('Pitman arm or idler missing, modified or detached');
  if (active && !isBodyEnabled(world, p.arm)) throw new RangeError('disabled Pitman arm');
}

export function pitmanState(
  world: World,
  pose: Pose,
  link: BodyHandle,
  hinge: JointHandle,
  p: VehiclePitman,
  angle: number,
  speed: number,
  torque: number,
  stopTorque: number
): VehiclePitmanState {
  const arm = bodyPose(world, p.arm),
    body = bodyPose(world, link);
  const u = getJoint(world, p.journal)!,
    d = getJoint(world, p.plane)!;
  // The neutral tip on the chassis shares the same location as the link's
  // local eye, with both frames aligned at assembly.
  const neutral = sub(d.localAnchorA, d.localAnchorB);
  return {
    ...p,
    angle,
    speed,
    torque,
    stopTorque,
    displacement: sub(pointToLocal(pose, body.position), neutral),
    center: body.position,
    velocity: getLinearVelocity(world, link),
    armCenter: arm.position,
    armVelocity: getLinearVelocity(world, p.arm),
    pivotForce: getJointReaction(world, hinge).force,
    journalForce: getJointReaction(world, p.journal).force,
    idlerForce: add(getJointReaction(world, p.idler).force, getJointReaction(world, p.plane).force),
    journalGap: length(sub(pointToWorld(arm, u.localAnchorA), pointToWorld(body, u.localAnchorB))),
    idlerError: getJointCoordinate(world, p.idler).position - p.lever,
    heightError: getJointAxisCoordinate(world, p.plane, 'LinX').position,
  };
}
