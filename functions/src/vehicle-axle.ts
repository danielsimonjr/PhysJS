/** Rigid anti-roll cranks, drop links and optional offset suspension springs. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld, type Pose } from './collision/pose';
import { add, cross, dot, length, scale, sub, unit } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointAxisCoordinate,
  getJointCoordinate,
  getJointReaction,
} from './joints/joints';
import type { VehicleOptions } from './vehicle';
import type { VehicleStrut, VehicleSuspensionOptions } from './vehicle-suspension';
import { addBody, getAngularVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';
import {
  attachStops,
  checkedStops,
  stopState,
  type VehicleSuspensionStops,
  type VehicleStopState,
} from './vehicle-stops';

/** Symmetric shock mounting at the initial suspension pose. */
export interface VehicleShockOptions {
  /** From moving eye to chassis eye in metres [outboard, up, forward]. */
  readonly offset: readonly number[];
  /** Free spring length in metres. Defaults to the initial eye separation. */
  readonly restLength?: number;
  /** Bump and rebound buffers evaluated along the actual shock length. */
  readonly stops?: VehicleSuspensionStops;
  /** Fraction from lower arm pivot to ball in (0,1]. Omit to load the hub centre. */
  readonly pickup?: number;
}

/** Two coaxial cranks on chassis +X bearings, linked by a torsion spring. */
export interface VehicleAntiRollOptions {
  /** Pivot to tip along +Z, m. */
  readonly lever: number;
  /** Initial height of each tip above its suspension attachment, m. */
  readonly drop: number;
  /** One crank's mass (kg) and principal moments (kg m²) at its midpoint. */
  readonly mass: number;
  readonly inertia: readonly number[];
  /** Twist stiffness in N m/rad and viscous damping in N m s/rad. */
  readonly stiffness: number;
  readonly damping: number;
  /** Fraction from lower pivot, rear arm pivot or axle centre to outer joint in (0,1]. Omit to load the hub centre. */
  readonly pickup?: number;
}

export interface VehicleAxles<T> {
  readonly front?: T;
  readonly rear?: T;
}

export interface VehicleAntiRollArm {
  readonly body: BodyHandle;
  readonly pivot: JointHandle;
  readonly link: JointHandle;
  /** Shared by the left and right cranks of this axle. */
  readonly torsion: JointHandle;
}

export interface VehicleAntiRollArmState extends VehicleAntiRollArm {
  /** Crank rotation about chassis +X (rad), and rate (rad/s). */
  readonly angle: number;
  readonly speed: number;
  /** World-space drop-link endpoints, on crank and suspension respectively. */
  readonly tip: readonly number[];
  readonly pickup: readonly number[];
  /** Current minus imposed drop-link length (m). */
  readonly linkError: number;
  /** Signed perpendicular lever for a unit link tension, about +X (m). */
  readonly momentArm: number;
  /** Constraint force on the suspension at the pickup in world N. */
  readonly force: readonly number[];
  /** Chassis bearing reactions on the crank, world N and N m. */
  readonly pivotForce: readonly number[];
  readonly pivotTorque: readonly number[];
}

export interface VehicleAntiRollState {
  readonly left: VehicleAntiRollArmState;
  readonly right: VehicleAntiRollArmState;
  /** Right minus left angle and angular speed, rad and rad/s. */
  readonly twist: number;
  readonly speed: number;
  /** Last mean spring-damper torque on right crank about +X, N m. */
  readonly torque: number;
  /** Stored energy (J) and instantaneous viscous loss (W) for this axle. */
  readonly elasticEnergy: number;
  readonly dampingPower: number;
}

export interface VehicleShockState {
  /** Eye positions in world metres. */
  readonly mount: readonly number[];
  readonly pickup: readonly number[];
  /** Axial length (m), extension speed (m/s) and free minus current length (m). */
  readonly length: number;
  readonly speed: number;
  readonly compression: number;
  /** Signed extension speed divided by hub travel speed, when defined. */
  readonly motionRatio?: number;
  readonly stops?: VehicleStopState;
  /** Last reaction on the suspension at the pickup in world N. */
  readonly force: readonly number[];
  /** Stored energy (J) and instantaneous viscous loss (W). */
  readonly elasticEnergy: number;
  readonly dampingPower: number;
}

export function checkedAxles(s: VehicleSuspensionOptions) {
  const pickup = (x: number | undefined, rear = false, bar = false) => {
    if (x === undefined) return {};
    if (
      !s.wishbone &&
      !(bar && !rear && s.frontMacPherson) &&
      !(rear && (s.rearTrailingArm || s.rearLeafAxle || s.rearThreeLinkAxle))
    )
      throw new RangeError('lower arm pickup requires a wishbone');
    if (scalar('arm pickup', x) > 1) throw new RangeError('arm pickup exceeds one');
    return { pickup: x };
  };
  const bar = (a: VehicleAntiRollOptions, rear = false) => {
    fields('anti-roll bar', a, [
      'lever',
      'drop',
      'mass',
      'inertia',
      'stiffness',
      'damping',
      'pickup',
    ]);
    return Object.freeze({
      lever: scalar('crank lever', a.lever),
      drop: scalar('drop link', a.drop),
      mass: scalar('crank mass', a.mass),
      inertia: Object.freeze(
        readValue('crank inertia', a.inertia, { components: 3, rule: 'positive' })
      ),
      stiffness: scalar('torsion stiffness', a.stiffness),
      damping: scalar('torsion damping', a.damping, 'nonNegative'),
      ...pickup(a.pickup, rear, true),
    });
  };
  const bars = (a: VehicleAxles<VehicleAntiRollOptions>) => {
    fields('anti-roll axles', a, ['front', 'rear']);
    if (a.front === undefined && a.rear === undefined)
      throw new RangeError('anti-roll needs at least one axle');
    return Object.freeze({
      ...(a.front !== undefined && { front: bar(a.front) }),
      ...(a.rear !== undefined && { rear: bar(a.rear, true) }),
    });
  };
  const shock = (a: VehicleShockOptions) => {
    fields('shock', a, ['offset', 'restLength', 'pickup', 'stops']);
    const offset = Object.freeze(vector('shock offset', a.offset));
    if (offset[1]! <= 0) throw new RangeError('shock mount must be above its pickup');
    scalar('shock length', length(offset));
    return Object.freeze({
      offset,
      ...pickup(a.pickup),
      ...(a.stops !== undefined && { stops: checkedStops(a.stops) }),
      ...(a.restLength !== undefined && { restLength: scalar('shock rest length', a.restLength) }),
    });
  };
  return {
    ...(s.shock !== undefined && { shock: shock(s.shock) }),
    ...(s.antiRoll !== undefined && { antiRoll: bars(s.antiRoll) }),
  };
}

/** A rear carrier can follow one of several physical linkages. */
export function rearLinkage(s: VehicleStrut | undefined) {
  return s?.trailingArm ?? s?.leafAxle ?? s?.threeLinkAxle;
}

// Follow the material point on the selected arm or beam throughout travel.
function attachment(world: World, s: VehicleStrut, fraction?: number) {
  if (fraction === undefined) return { body: s.body, point: bodyPose(world, s.body).position };
  const beam = s.leafAxle ?? s.threeLinkAxle;
  if (beam) {
    const { body, carrier } = beam;
    return {
      body,
      point: pointToWorld(
        bodyPose(world, body),
        scale(getJoint(world, carrier)!.localAnchorA, fraction)
      ),
    };
  }
  const { body, pivot, ball } = s.trailingArm
    ? { ...s.trailingArm, ball: s.trailingArm.carrier }
    : (s.frontStrut ?? s.wishbone!).lower;
  const inner = getJoint(world, pivot)!.localAnchorB;
  const outer = getJoint(world, ball)!.localAnchorA;
  return {
    body,
    point: pointToWorld(bodyPose(world, body), add(inner, scale(sub(outer, inner), fraction))),
  };
}

export function mountAxles(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  o: VehicleOptions,
  s: VehicleSuspensionOptions,
  struts: VehicleStrut[]
) {
  const { shock, antiRoll } = s;
  if (shock)
    for (const [i, strut] of struts.entries()) {
      if (rearLinkage(strut) || strut.frontStrut) continue;
      const { body, point } = attachment(world, strut, shock.pickup);
      const [x, y, z] = shock.offset;
      const offset = directionToWorld(pose, [i % 2 ? x! : -x!, y!, z!]);
      const joint = addJoint(world, {
        type: 'distance',
        bodyA: chassis,
        bodyB: body,
        anchorA: add(point, offset),
        anchorB: point,
        motorTarget: shock.restLength ?? length(shock.offset),
        motorStiffness: o.stiffness,
        motorDamping: o.damping,
        maxMotorForce: Number.MAX_VALUE,
      });
      attachStops(world, joint, shock.stops);
      struts[i] = Object.freeze({ ...strut, shock: joint });
    }
  if (!antiRoll) return;
  const axis = directionToWorld(pose, [1, 0, 0]);
  function bar(i: number, a: VehicleAntiRollOptions) {
    function crank(strut: VehicleStrut) {
      const end = attachment(world, strut, a.pickup);
      const tip = add(end.point, directionToWorld(pose, [0, a.drop, 0]));
      const eye = sub(tip, directionToWorld(pose, [0, 0, a.lever]));
      const center = scale(add(tip, eye), 0.5);
      const body = addBody(world, {
        type: 'dynamic',
        mass: a.mass,
        inertia: a.inertia,
        position: center,
        rotation: pose.rotation,
        enabled: isBodyEnabled(world, chassis),
        linearVelocity: velocityAtPoint(world, chassis, center),
        angularVelocity: getAngularVelocity(world, chassis),
      });
      const pivot = addJoint(world, {
        type: 'hinge',
        bodyA: chassis,
        bodyB: body,
        axis,
        anchorA: eye,
      });
      const link = addJoint(world, {
        type: 'distance',
        bodyA: body,
        bodyB: end.body,
        anchorA: tip,
        anchorB: end.point,
        restLength: a.drop,
      });
      return { eye, handles: { body, pivot, link } };
    }
    const left = crank(struts[i]!),
      right = crank(struts[i + 1]!);
    // The chassis bearings carry the radial loads. Only a pure, equal and
    // opposite couple crosses the shaft. No redundant linear constraints.
    const torsion = addJoint(world, {
      type: 'generic',
      bodyA: left.handles.body,
      bodyB: right.handles.body,
      axis,
      secondaryAxis: directionToWorld(pose, [0, 1, 0]),
      anchorA: scale(add(left.eye, right.eye), 0.5),
      continuousAxis: 'AngX',
      axisControls: {
        AngX: {
          motor: {
            target: 0,
            stiffness: a.stiffness,
            damping: a.damping,
            maxEffort: Number.MAX_VALUE,
          },
        },
      },
    });
    for (const [side, { handles }] of [left, right].entries()) {
      const arm = Object.freeze({ ...handles, torsion });
      struts[i + side] = Object.freeze({ ...struts[i + side]!, antiRoll: arm });
    }
  }
  if (antiRoll.front) bar(0, antiRoll.front);
  if (antiRoll.rear) bar(2, antiRoll.rear);
}

export function checkAxles(
  world: World,
  chassis: BodyHandle,
  suspension: VehicleSuspensionOptions,
  struts: readonly VehicleStrut[],
  active: boolean
) {
  if (!suspension.shock && !suspension.antiRoll) return;
  for (const [i, strut] of struts.entries()) {
    const rear = rearLinkage(strut);
    const target = (pickup?: number) =>
      pickup === undefined
        ? strut.body
        : (rear?.body ?? (strut.frontStrut ?? strut.wishbone!).lower.body);
    if (suspension.shock && !rear && !strut.frontStrut) {
      const shock = strut.shock === undefined ? undefined : getJoint(world, strut.shock);
      if (
        shock?.type !== 'distance' ||
        shock.bodyA !== chassis ||
        shock.bodyB !== target(suspension.shock.pickup) ||
        shock.axisSpring ||
        shock.limits ||
        !shock.servo
      )
        throw new RangeError('suspension shock is missing or detached');
    }
    const spec = i < 2 ? suspension.antiRoll?.front : suspension.antiRoll?.rear;
    if (!spec) continue;
    const arm = strut.antiRoll;
    const other = struts[i ^ 1]!.antiRoll;
    if (!arm || !other || arm.torsion !== other.torsion)
      throw new RangeError('missing anti-roll arm');
    const pivot = getJoint(world, arm.pivot);
    const link = getJoint(world, arm.link);
    const bar = getJoint(world, arm.torsion);
    const motor = bar?.axisControls?.AngX?.motor;
    if (
      pivot?.type !== 'hinge' ||
      pivot.bodyA !== chassis ||
      pivot.bodyB !== arm.body ||
      link?.type !== 'distance' ||
      link.bodyA !== arm.body ||
      link.bodyB !== target(spec.pickup) ||
      link.servo ||
      link.motor ||
      link.axisSpring ||
      link.limits ||
      bar?.type !== 'generic' ||
      bar.bodyA !== (i % 2 ? other : arm).body ||
      bar.bodyB !== (i % 2 ? arm : other).body ||
      bar.lockedAxes ||
      bar.continuousAxis !== 'AngX' ||
      Object.keys(bar.axisControls ?? {}).length !== 1 ||
      motor?.target === undefined ||
      motor.model === 'acceleration' ||
      motor.speed ||
      getBodyType(world, arm.body) !== 'dynamic'
    )
      throw new RangeError('anti-roll linkage is missing, modified or detached');
    if (active && !isBodyEnabled(world, arm.body)) throw new RangeError('disabled anti-roll arm');
  }
}

export function shockState(
  world: World,
  handle: JointHandle,
  travelSpeed: number
): VehicleShockState {
  const j = getJoint(world, handle)!;
  const { target, stiffness, damping } = j.servo!;
  const { position, speed } = getJointCoordinate(world, handle);
  const compression = target - position;
  const mount = pointToWorld(bodyPose(world, j.bodyA), j.localAnchorA);
  const pickup = pointToWorld(bodyPose(world, j.bodyB), j.localAnchorB);
  const stops =
    j.travelStops && stopState(world, handle, j.travelStops, position, sub(pickup, mount));
  return {
    mount,
    pickup,
    ...(stops && { stops }),
    length: position,
    speed,
    compression,
    ...(Math.abs(travelSpeed) > 1e-9 && { motionRatio: speed / travelSpeed }),
    force: getJointReaction(world, handle, stops ? undefined : 'motor').force,
    elasticEnergy: 0.5 * stiffness * compression ** 2 + (stops?.elasticEnergy ?? 0),
    dampingPower: damping * speed ** 2,
  };
}

export function barState(
  world: World,
  pose: Pose,
  left: VehicleAntiRollArm,
  right: VehicleAntiRollArm
): VehicleAntiRollState {
  const axis = directionToWorld(pose, [1, 0, 0]);
  function arm(a: VehicleAntiRollArm): VehicleAntiRollArmState {
    const link = getJoint(world, a.link)!;
    const { position, speed } = getJointCoordinate(world, a.pivot);
    const local = bodyPose(world, a.body);
    const tip = pointToWorld(local, link.localAnchorA);
    const pickup = pointToWorld(bodyPose(world, link.bodyB), link.localAnchorB);
    const radial = directionToWorld(
      local,
      sub(link.localAnchorA, getJoint(world, a.pivot)!.localAnchorB)
    );
    const delta = sub(pickup, tip);
    const direction = unit(delta);
    const reaction = getJointReaction(world, a.pivot);
    return {
      ...a,
      angle: position,
      speed,
      tip,
      pickup,
      linkError: length(delta) - link.restLength,
      momentArm: direction ? dot(axis, cross(radial, direction)) : 0,
      force: getJointReaction(world, a.link).force,
      pivotForce: reaction.force,
      pivotTorque: reaction.torque,
    };
  }
  const { position, speed } = getJointAxisCoordinate(world, left.torsion, 'AngX');
  const { target, stiffness, damping } = getJoint(world, left.torsion)!.axisControls!.AngX!.motor!;
  // Report the impulse's original magnitude with its sign about the shaft.
  // As for shocks, assume less than a quarter turn in one step.
  const torque = getJointReaction(world, left.torsion, 'motor').torque;
  return {
    left: arm(left),
    right: arm(right),
    twist: position,
    speed,
    torque: Math.sign(dot(axis, torque)) * length(torque),
    elasticEnergy: 0.5 * stiffness! * (position - target!) ** 2,
    dampingPower: (damping ?? 0) * speed ** 2,
  };
}
