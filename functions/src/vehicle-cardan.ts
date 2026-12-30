/** Steering column with one Cardan cross or a pair on a phased intermediate shaft. */
import { quaternionFromAxisAngle, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import {
  JointAxesMask,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld, type Pose } from './collision/pose';
import { add, cross, dot, scale, unit } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointAxisCoordinate,
  getJointReaction,
  getUniversalJointState,
} from './joints/joints';
import { addBody, getAngularVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';
import type { VehicleSteeringRotor } from './vehicle-column';

export interface VehicleCardanOptions {
  /** Signed bend in radians about chassis X. Positive rises towards the driver. */
  readonly bend: number;
  /** Straight distance from the pinion to the lower cross, m. */
  readonly lowerLength: number;
  /** Rotating lower shaft, with its center at the lower cross. */
  readonly output: VehicleSteeringRotor;
  /** Inclined shaft's lower journal rotation from +X about its signed axle, rad. */
  readonly phase?: number;
  /** Optional second joint. Handwheel and output are then parallel. */
  readonly intermediate?: {
    readonly length: number;
    readonly rotor: VehicleSteeringRotor;
    /** Upper minus lower journal rotation on the inclined shaft in rad. Defaults to zero. */
    readonly phaseOffset?: number;
  };
}

export interface VehicleCardan {
  readonly output: BodyHandle;
  readonly bearing: JointHandle;
  readonly lower: JointHandle;
  readonly intermediate?: {
    readonly shaft: BodyHandle;
    readonly bearing: JointHandle;
    readonly upper: JointHandle;
  };
}

export interface VehicleCardanState extends VehicleCardan {
  /** Output angle in radians and speed in rad/s relative to the chassis. */
  readonly angle: number;
  readonly speed: number;
  /** Intermediate angle and speed. Present for a double Cardan assembly. */
  readonly intermediateAngle?: number;
  readonly intermediateSpeed?: number;
  /** Torques on the upper rotor (handwheel or sleeve) and output shaft about their signed axes in N m. */
  readonly handwheelTorque: number;
  readonly outputTorque: number;
  /** Peak absolute right-angle error (rad) and cross center separation (m). */
  readonly error: number;
  readonly drift: number;
}

export function checkedRotor(name: string, r: VehicleSteeringRotor) {
  fields(name, r, ['mass', 'inertia']);
  return Object.freeze({
    mass: scalar(name + ' mass', r.mass),
    inertia: Object.freeze(
      readValue(name + ' inertia', r.inertia, { components: 3, rule: 'positive' })
    ),
  });
}

export function checkedCardan(c: VehicleCardanOptions, length: number) {
  fields('Cardan', c, ['bend', 'lowerLength', 'phase', 'output', 'intermediate']);
  const bend = scalar('Cardan bend', c.bend, 'finite');
  if (Math.abs(bend) >= Math.PI / 2 - 1e-6)
    throw new RangeError('Cardan bend too close to or beyond a right angle');
  const lowerLength = scalar('lower shaft length', c.lowerLength);
  const phase = scalar('Cardan phase', c.phase === undefined ? 0 : c.phase, 'finite');
  const m = c.intermediate;
  if (m !== undefined) fields('intermediate shaft', m, ['length', 'rotor', 'phaseOffset']);
  const intermediate =
    m === undefined
      ? undefined
      : Object.freeze({
          rotor: checkedRotor('intermediate shaft', m.rotor),
          length: scalar('intermediate length', m.length),
          phaseOffset: scalar(
            'Cardan phase offset',
            m.phaseOffset === undefined ? 0 : m.phaseOffset,
            'finite'
          ),
        });
  if (intermediate) scalar('upper journal phase', phase + intermediate.phaseOffset, 'finite');
  if (lowerLength + (intermediate?.length ?? 0) >= length)
    throw new RangeError('column length leaves no handwheel shaft');
  return Object.freeze({
    bend,
    lowerLength,
    phase,
    output: checkedRotor('output shaft', c.output),
    ...(intermediate && { intermediate }),
  });
}

const swing = JointAxesMask.AngY | JointAxesMask.AngZ;

export function columnRotor(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  rotor: VehicleSteeringRotor,
  center: number[],
  bend = 0
) {
  const position = pointToWorld(pose, center);
  return addBody(world, {
    type: 'dynamic',
    ...rotor,
    position,
    rotation:
      bend === 0
        ? pose.rotation
        : quaternionMultiply([...pose.rotation], quaternionFromAxisAngle([1, 0, 0], bend)),
    linearVelocity: velocityAtPoint(world, chassis, position),
    angularVelocity: getAngularVelocity(world, chassis),
    enabled: isBodyEnabled(world, chassis),
  });
}

function axle(world: World, rotor: BodyHandle, sign: number) {
  return directionToWorld(bodyPose(world, rotor), [0, 0, sign]);
}

export function mountCardan(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  sign: number,
  center: number[],
  length: number,
  hand: VehicleSteeringRotor,
  c: ReturnType<typeof checkedCardan>
) {
  const { bend, lowerLength, intermediate: m, phase } = c;
  const inclined = [0, Math.sin(bend), -Math.cos(bend)];
  const lower = add(center, [0, 0, -lowerLength]);
  const upper = add(lower, scale(inclined, m?.length ?? 0));
  const reach = length - lowerLength - (m?.length ?? 0);
  const handwheel = columnRotor(
    world,
    chassis,
    pose,
    hand,
    add(upper, scale(m ? [0, 0, -1] : inclined, reach)),
    m ? 0 : bend
  );
  const output = columnRotor(world, chassis, pose, c.output, lower);
  // Cross anchors already fix translation. Adding three more bearing rows
  // here would duplicate those equations in the closed mechanism.
  function bearing(shaft: BodyHandle) {
    return addJoint(world, {
      type: 'generic',
      bodyA: chassis,
      bodyB: shaft,
      anchorA: bodyPose(world, shaft).position,
      axis: axle(world, shaft, sign),
      lockedAxes: swing,
      continuousAxis: 'AngX',
    });
  }
  const shaft = m
    ? columnRotor(world, chassis, pose, m.rotor, scale(add(lower, upper), 0.5), bend)
    : handwheel;
  function link(straight: BodyHandle, pivot: number[], p: number) {
    const axis = [
      Math.cos(p),
      sign * Math.sin(p) * Math.cos(bend),
      sign * Math.sin(p) * Math.sin(bend),
    ];
    // Choose the straight journal perpendicular to both the other
    // journal and the straight shaft. This fixes the assembled phase.
    const secondary = unit(cross([0, 0, sign], axis))!;
    return addJoint(world, {
      type: 'universal',
      bodyA: shaft,
      bodyB: straight,
      anchorA: pointToWorld(pose, pivot),
      axis: directionToWorld(pose, axis),
      secondaryAxis: directionToWorld(pose, secondary),
    });
  }
  const intermediate = m
    ? Object.freeze({
        shaft,
        bearing: bearing(shaft),
        upper: link(handwheel, upper, phase + m.phaseOffset),
      })
    : undefined;
  const cardan = Object.freeze({
    output,
    bearing: bearing(output),
    lower: link(output, lower, phase),
    ...(intermediate && { intermediate }),
  });
  return { handwheel, cardan };
}

export function checkCardan(
  world: World,
  chassis: BodyHandle,
  hand: BodyHandle,
  c: VehicleCardan,
  active: boolean
) {
  function checkBearing(body: BodyHandle, h: JointHandle) {
    const j = getJoint(world, h);
    if (
      j?.type !== 'generic' ||
      j.bodyA !== chassis ||
      j.bodyB !== body ||
      j.lockedAxes !== swing ||
      j.axisControls ||
      j.continuousAxis !== 'AngX' ||
      getBodyType(world, body) !== 'dynamic' ||
      (active && !isBodyEnabled(world, body))
    )
      throw new RangeError('missing, disabled or modified Cardan bearing');
  }
  function checkLink(h: JointHandle, straight: BodyHandle) {
    const j = getJoint(world, h);
    if (
      j?.type !== 'universal' ||
      j.bodyA !== (c.intermediate?.shaft ?? hand) ||
      j.bodyB !== straight
    )
      throw new RangeError('missing or detached Cardan joint');
  }
  checkBearing(c.output, c.bearing);
  checkLink(c.lower, c.output);
  if (c.intermediate) {
    checkBearing(c.intermediate.shaft, c.intermediate.bearing);
    checkLink(c.intermediate.upper, hand);
  }
}

export function cardanState(
  world: World,
  hand: BodyHandle,
  sign: number,
  c: VehicleCardan
): VehicleCardanState {
  const output = getJointAxisCoordinate(world, c.bearing, 'AngX');
  const m = c.intermediate && getJointAxisCoordinate(world, c.intermediate.bearing, 'AngX');
  const lower = getUniversalJointState(world, c.lower);
  const upper = c.intermediate && getUniversalJointState(world, c.intermediate.upper);
  const torque = getJointReaction(world, c.lower).torque;
  const onHand = c.intermediate
    ? getJointReaction(world, c.intermediate.upper).torque
    : scale(torque, -1);
  return {
    ...c,
    angle: output.position,
    speed: output.speed,
    ...(m && { intermediateAngle: m.position, intermediateSpeed: m.speed }),
    handwheelTorque: dot(axle(world, hand, sign), onHand),
    outputTorque: dot(axle(world, c.output, sign), torque),
    error: Math.max(Math.abs(lower.error), Math.abs(upper?.error ?? 0)),
    drift: Math.max(lower.drift, upper?.drift ?? 0),
  };
}
