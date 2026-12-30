/** Coupled non-steering rear suspension with a rigid axle tube. */
import {
  JointAxesMask,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld, type Pose } from './collision/pose';
import { length, neg, sub, type Vec } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { addJoint, getJoint, getJointAxisCoordinate, getJointReaction } from './joints/joints';
import { attachStops, checkedStops, type VehicleSuspensionStops } from './vehicle-stops';
import {
  addBody,
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  isBodyEnabled,
} from './world/bodies';
import { readValue } from './world/validate';
import type { VehicleOptions } from './vehicle';

/** Ideal leaf guidance with two axial spring-dampers. */
export interface VehicleLeafAxleOptions {
  /** Mass and principal moments of the tube alone in initial chassis axes, kg and kg m². */
  readonly mass: number;
  readonly inertia: Vec;
  /** Lateral distance between the two spring lines, m, at most the wheel track. */
  readonly springTrack: number;
  /** Rear spring free length, stiffness and damping in SI units. Default to vehicle values. */
  readonly restLength?: number;
  readonly stiffness?: number;
  readonly damping?: number;
  /** Bump and rebound buffers on the spring lines. */
  readonly stops?: VehicleSuspensionStops;
}

export interface VehicleLeafAxle {
  /** Shared axle tube and chassis guide, the same handles on both rear corners. */
  readonly body: BodyHandle;
  readonly guide: JointHandle;
  /** This side's fixed connection from the tube to the non-spinning carrier. */
  readonly carrier: JointHandle;
}

export interface VehicleLeafAxleState {
  /** Tube centre, centre velocity and rightward bearing axis in world coordinates. */
  readonly center: Vec;
  readonly velocity: Vec;
  readonly axle: Vec;
  /** Travel from assembly along tube +Y and rate, m and m/s. */
  readonly heave: number;
  readonly heaveSpeed: number;
  /** Roll relative to chassis around +Z (right wheel rising), rad and rad/s. */
  readonly roll: number;
  readonly rollSpeed: number;
  /** Constrained translation residual and side-specific hub attachment gap, m. */
  readonly guideGap: number;
  readonly carrierGap: number;
  /** Last world-space reaction on the whole tube at the chassis guide point. */
  readonly guideForce: Vec;
  readonly guideTorque: Vec;
  /** Last world-space reaction on this side's carrier at the hub. */
  readonly carrierForce: Vec;
  readonly carrierTorque: Vec;
}

export function checkedLeafAxle(
  a: VehicleLeafAxleOptions,
  track: number,
  initialLength: number,
  extra: readonly string[] = []
) {
  fields('rear axle', a, [
    ...extra,
    'mass',
    'inertia',
    'springTrack',
    'stiffness',
    'damping',
    'restLength',
    'stops',
  ]);
  const springTrack = scalar('spring track', a.springTrack);
  if (springTrack > track || initialLength <= 0)
    throw new RangeError('expected spring track within wheel track and positive initial length');
  return Object.freeze({
    mass: scalar('axle tube mass', a.mass),
    springTrack,
    inertia: Object.freeze(
      readValue('axle tube inertia', a.inertia, { components: 3, rule: 'positive' })
    ),
    ...(a.restLength !== undefined && {
      restLength: scalar('rear spring rest length', a.restLength),
    }),
    ...(a.stiffness !== undefined && { stiffness: scalar('rear spring stiffness', a.stiffness) }),
    ...(a.damping !== undefined && {
      damping: scalar('rear spring damping', a.damping, 'nonNegative'),
    }),
    ...(a.stops !== undefined && { stops: checkedStops(a.stops) }),
  });
}

const mask = JointAxesMask.LinX | JointAxesMask.LinZ | JointAxesMask.AngY | JointAxesMask.AngZ;

export function mountAxleTube(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  o: VehicleOptions,
  initialLength: number,
  a: VehicleLeafAxleOptions
) {
  const z = -o.wheelbase / 2,
    y = o.anchorY - initialLength;
  const position = pointToWorld(pose, [0, y, z]);
  const body = addBody(world, {
    type: 'dynamic',
    mass: a.mass,
    inertia: a.inertia,
    position,
    rotation: pose.rotation,
    linearVelocity: velocityAtPoint(world, chassis, position),
    angularVelocity: getAngularVelocity(world, chassis),
    enabled: isBodyEnabled(world, chassis),
  });
  const sideAssembly = (hub: BodyHandle, center: Vec, side: number) => {
    const carrier = addJoint(world, { type: 'fixed', bodyA: body, bodyB: hub, anchorA: center });
    const x = (side * a.springTrack) / 2;
    const shock = addJoint(world, {
      type: 'distance',
      bodyA: chassis,
      bodyB: body,
      anchorA: pointToWorld(pose, [x, o.anchorY, z]),
      anchorB: pointToWorld(pose, [x, y, z]),
      motorTarget: a.restLength ?? o.restLength,
      motorStiffness: a.stiffness ?? o.stiffness,
      motorDamping: a.damping ?? o.damping,
      maxMotorForce: Number.MAX_VALUE,
    });
    attachStops(world, shock, a.stops);
    return { carrier, shock };
  };
  return { body, position, sideAssembly };
}

export function mountLeafAxle(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  o: VehicleOptions,
  initialLength: number,
  a: VehicleLeafAxleOptions
) {
  const { body, position, sideAssembly } = mountAxleTube(world, chassis, pose, o, initialLength, a);
  // Body A supplies the moving frame. Native leaf guidance translates
  // along the tilted axle's +Y. Fixing this axis to the chassis would
  // incorrectly suppress the lateral motion during combined roll and heave.
  const guide = addJoint(world, {
    type: 'generic',
    bodyA: body,
    bodyB: chassis,
    axis: directionToWorld(pose, [0, 0, 1]),
    secondaryAxis: directionToWorld(pose, [0, 1, 0]),
    anchorA: position,
    lockedAxes: mask,
  });
  return (hub: BodyHandle, center: Vec, side: number) => {
    const { carrier, shock } = sideAssembly(hub, center, side);
    return { leafAxle: Object.freeze({ body, guide, carrier }), shock };
  };
}

export function checkAxleTube(
  world: World,
  chassis: BodyHandle,
  hub: BodyHandle,
  a: Pick<VehicleLeafAxle, 'body' | 'carrier'>,
  shock: JointHandle | undefined,
  active: boolean
) {
  const c = getJoint(world, a.carrier),
    s = shock === undefined ? undefined : getJoint(world, shock);
  if (
    c?.type !== 'fixed' ||
    c.bodyA !== a.body ||
    c.bodyB !== hub ||
    s?.type !== 'distance' ||
    s.bodyA !== chassis ||
    s.bodyB !== a.body ||
    !s.servo ||
    s.axisSpring ||
    s.limits ||
    getBodyType(world, a.body) !== 'dynamic'
  )
    throw new RangeError('rear axle is missing, modified or detached');
  if (active && !isBodyEnabled(world, a.body)) throw new RangeError('disabled rear axle tube');
}

export function checkLeafAxle(
  world: World,
  chassis: BodyHandle,
  hub: BodyHandle,
  a: VehicleLeafAxle,
  shock: JointHandle | undefined,
  active: boolean
) {
  checkAxleTube(world, chassis, hub, a, shock, active);
  const g = getJoint(world, a.guide);
  if (
    g?.type !== 'generic' ||
    g.bodyA !== a.body ||
    g.bodyB !== chassis ||
    g.lockedAxes !== mask ||
    g.axisControls
  )
    throw new RangeError('leaf axle guide is missing, modified or detached');
}

export function axleTubeState(
  world: World,
  hub: BodyHandle,
  a: Pick<VehicleLeafAxle, 'body' | 'carrier'>
) {
  const tube = bodyPose(world, a.body),
    carrier = getJoint(world, a.carrier)!;
  const cr = getJointReaction(world, a.carrier);
  return {
    center: tube.position,
    velocity: getLinearVelocity(world, a.body),
    axle: directionToWorld(tube, [1, 0, 0]),
    carrierGap: length(
      sub(
        pointToWorld(tube, carrier.localAnchorA),
        pointToWorld(bodyPose(world, hub), carrier.localAnchorB)
      )
    ),
    carrierForce: cr.force,
    carrierTorque: cr.torque,
  };
}

export function leafAxleState(
  world: World,
  hub: BodyHandle,
  a: VehicleLeafAxle
): VehicleLeafAxleState {
  const roll = getJointAxisCoordinate(world, a.guide, 'AngX'),
    heave = getJointAxisCoordinate(world, a.guide, 'LinY');
  const gr = getJointReaction(world, a.guide);
  return {
    ...axleTubeState(world, hub, a),
    heave: -heave.position,
    heaveSpeed: -heave.speed,
    roll: -roll.position,
    rollSpeed: -roll.speed,
    guideGap: Math.hypot(
      getJointAxisCoordinate(world, a.guide, 'LinX').position,
      getJointAxisCoordinate(world, a.guide, 'LinZ').position
    ),
    guideForce: neg(gr.force),
    guideTorque: neg(gr.torque),
  };
}
