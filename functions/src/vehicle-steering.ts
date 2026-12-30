/** Front steering through a force-limited translating rack and two rigid tie rods. */
import { quaternionFromAxisAngle, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  directionToLocal,
  directionToWorld,
  pointToLocal,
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
  getJointReaction,
  setJointServo,
} from './joints/joints';
import {
  checkedColumn,
  checkColumn,
  mountColumn,
  commandColumn,
  columnState,
  type VehicleSteeringColumn,
  type VehicleColumnOptions,
  type VehicleColumnState,
} from './vehicle-column';
import type { Vehicle, VehicleOptions } from './vehicle';
import type { VehicleStrut } from './vehicle-suspension';
import { addBody, getAngularVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';

/** Front geometry measured in chassis axes at the initial suspension pose. */
export interface VehicleSteeringOptions {
  /** Distance between the rack eyes in m, with the centre on the chassis centreline. */
  readonly span: number;
  /** Rack eye [up,forward] from nominal hub height and front axle station, m. */
  readonly mount: readonly number[];
  /** Outer tie-rod eye from the nominal hub [outboard,up,forward] in m. */
  readonly arm: readonly number[];
  /** Kingpin line [outboard,forward] from the nominal hub in m. Default [0,0]. */
  readonly kingpin?: readonly number[];
  /** Assembly toe-in in radians per front wheel. Default zero. */
  readonly toe?: number;
  /** Optional inertial handwheel, torsion bar, pinion and electric assist. */
  readonly column?: VehicleColumnOptions;
  /** Pitch radius in m. Used for rack-to-pinion conversion with or without a column. */
  readonly pinionRadius: number;
  /** Rack mass (kg) and principal moments (kg m²) in chassis axes. */
  readonly mass: number;
  readonly inertia: readonly number[];
  /** Position servo stiffness (N/m), damping (N s/m) and force limit (N). */
  readonly stiffness: number;
  readonly damping: number;
  readonly maxForce: number;
}

export interface VehicleSteeringRack {
  readonly body: BodyHandle;
  readonly joint: JointHandle;
  /** Signed rack displacement along +X for steering input +1, in m. */
  readonly travel: number;
  readonly column?: VehicleSteeringColumn;
}
export interface VehicleTieRod {
  readonly joint: JointHandle;
  /** A point on the kingpin line, in carrier coordinates. */
  readonly kingpin: readonly number[];
}
export interface VehicleTieRodState {
  /** Wheel heading relative to the chassis, positive towards +X, rad. */
  readonly angle: number;
  /** Relative angular velocity projected on the moving kingpin, rad/s. */
  readonly speed: number;
  /** Current rod endpoints and kingpin point in world metres, and unit axis. */
  readonly inner: readonly number[];
  readonly outer: readonly number[];
  readonly pivot: readonly number[];
  readonly axis: readonly number[];
  /** Current length minus imposed length in m. */
  readonly error: number;
  /** World force on the upright in N and its moment around the kingpin in N m. */
  readonly force: readonly number[];
  readonly torque: number;
}
export interface VehicleSteeringState extends VehicleSteeringRack {
  readonly column?: VehicleColumnState;
  /** Rack travel, target (m) and speed (m/s) along chassis +X. */
  readonly position: number;
  readonly target: number;
  readonly speed: number;
  /** Drive (mesh or direct actuator) and end-stop reactions on the rack along +X, in N. */
  readonly force: number;
  readonly stopForce: number;
  /** Pinion angle (rad), speed (rad/s) and torque delivered to the rack (N m). */
  readonly pinionAngle: number;
  readonly pinionSpeed: number;
  readonly pinionTorque: number;
  /** Sum of both tie-rod reactions on the rack along +X, N. */
  readonly tieForce: number;
  readonly left: VehicleTieRodState;
  readonly right: VehicleTieRodState;
  /** Left minus right wheel heading, rad. Positive denotes toe-in. */
  readonly toe: number;
  /** Dimensionless rear-axle intersection residual, using the moving hub locations. */
  readonly ackermannError: number;
}

export function checkedSteering(a: VehicleSteeringOptions) {
  fields('steering rack', a, [
    'span',
    'mount',
    'arm',
    'kingpin',
    'toe',
    'pinionRadius',
    'column',
    'mass',
    'inertia',
    'stiffness',
    'damping',
    'maxForce',
  ]);
  const pair = (name: string, x: unknown) =>
    Object.freeze(readValue(name, x, { components: 2, rule: 'finite' }));
  return Object.freeze({
    span: scalar('rack span', a.span),
    mount: pair('rack mount', a.mount),
    arm: Object.freeze(vector('steering arm', a.arm)),
    kingpin: pair('kingpin offset', a.kingpin === undefined ? [0, 0] : a.kingpin),
    toe: scalar('toe', a.toe === undefined ? 0 : a.toe, 'finite'),
    ...(a.column !== undefined && { column: checkedColumn(a.column, a.span) }),
    pinionRadius: scalar('pinion radius', a.pinionRadius),
    mass: scalar('rack mass', a.mass),
    inertia: Object.freeze(
      readValue('rack inertia', a.inertia, { components: 3, rule: 'positive' })
    ),
    stiffness: scalar('rack stiffness', a.stiffness),
    damping: scalar('rack damping', a.damping, 'nonNegative'),
    maxForce: scalar('rack force limit', a.maxForce),
  });
}

type Steering = ReturnType<typeof checkedSteering>;

// With suspension held at assembly, a rod and steering arm form a triangle
// in XZ. Follow the branch containing neutral, staying short of either toggle.
// Keep the full-scale mean yaw equal to maxSteer for any feasible geometry.
export function rackTravel(a: Steering, o: VehicleOptions) {
  const half = (o.track - a.span) / 2 + a.kingpin[0]!;
  const x = a.arm[0]! - a.kingpin[0]!,
    z = a.arm[2]! - a.kingpin[1]!;
  const dz = a.mount[1]! - a.kingpin[1]!;
  const radius = Math.hypot(x, z),
    rod = Math.hypot(half + x, z - dz);
  const b0 = -half * z - x * dz;
  if (!(half > 0 && half + x > 0 && Math.abs(b0) > 1e-10 * radius * rod))
    throw new RangeError('rack eyes must be inboard with nonzero steering leverage');
  // For right-hand geometry, dx = rack position - half. Reflection
  // exchanges left and right and negates travel and angle.
  const limit = Math.min(
    half - Math.sqrt(Math.max(0, (rod - radius) ** 2 - dz ** 2)),
    Math.sqrt((rod + radius) ** 2 - dz ** 2) - half
  );
  if (!Number.isFinite(limit) || limit <= 0) throw new RangeError('invalid steering triangle');
  const yaw = (q: number) => {
    const dx = q - half;
    const A = x * dx + z * dz,
      B = z * dx - x * dz,
      C = (radius ** 2 + dx ** 2 + dz ** 2 - rod ** 2) / 2;
    const alpha =
      Math.atan2(B, A) - Math.sign(b0) * Math.acos(Math.max(-1, Math.min(1, C / Math.hypot(A, B))));
    return Math.atan2(Math.sin(alpha), Math.cos(alpha));
  };
  const sign = -Math.sign(b0);
  let lo = 0,
    hi = limit * (1 - 1e-7);
  const mean = (q: number) => (yaw(sign * q) - yaw(-sign * q)) / 2;
  if (!(mean(hi) >= o.maxSteer)) throw new RangeError('maxSteer exceeds steering linkage travel');
  for (let i = 0; i < 55; i++) {
    const mid = (lo + hi) / 2;
    if (mean(mid) < o.maxSteer) lo = mid;
    else hi = mid;
  }
  const travel = sign * hi;
  const maxYaw = Math.max(Math.abs(yaw(travel)), Math.abs(yaw(-travel)));
  if (
    !(maxYaw + Math.abs(a.toe) < Math.PI / 2) ||
    !Number.isFinite(travel / a.pinionRadius) ||
    !Number.isFinite(a.maxForce * a.pinionRadius)
  )
    throw new RangeError('steering range or toe outside forward wheel range');
  return travel;
}

export function knucklePose(pose: Pose, hub: number[], a: Steering, side: number) {
  const pivot = add(hub, [side * a.kingpin[0]!, 0, a.kingpin[1]!]);
  const yaw = -side * a.toe;
  return {
    pivot,
    rotation:
      yaw === 0
        ? pose.rotation
        : quaternionMultiply([...pose.rotation], quaternionFromAxisAngle([0, 1, 0], yaw)),
  };
}

export function mountSteering(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  o: VehicleOptions,
  a: Steering,
  initialLength: number,
  struts: VehicleStrut[],
  travel: number
): VehicleSteeringRack {
  const z = o.wheelbase / 2,
    y = o.anchorY - initialLength;
  const mount = [0, y + a.mount[0]!, z + a.mount[1]!];
  const center = pointToWorld(pose, mount);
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
  const stroke = Math.abs(travel);
  const joint = addJoint(world, {
    type: 'prismatic',
    bodyA: chassis,
    bodyB: body,
    axis: directionToWorld(pose, [1, 0, 0]),
    anchorA: center,
    limits: [-stroke, stroke],
    ...(!a.column && {
      motorTarget: 0,
      motorStiffness: a.stiffness,
      motorDamping: a.damping,
      maxMotorForce: a.maxForce,
    }),
  });
  for (const i of [0, 1]) {
    const side = i ? 1 : -1,
      strut = struts[i]!;
    const hub = [(side * o.track) / 2, y, z];
    const pivot = pointToWorld(pose, add(hub, [side * a.kingpin[0]!, 0, a.kingpin[1]!]));
    const kingpin = Object.freeze(pointToLocal(bodyPose(world, strut.body), pivot));
    const tie = addJoint(world, {
      type: 'distance',
      bodyA: body,
      bodyB: strut.body,
      anchorA: pointToWorld(pose, add(mount, [(side * a.span) / 2, 0, 0])),
      anchorB: pointToWorld(pose, add(hub, [side * a.arm[0]!, a.arm[1]!, a.arm[2]!])),
    });
    struts[i] = Object.freeze({ ...strut, tieRod: Object.freeze({ joint: tie, kingpin }) });
  }
  const column = a.column && mountColumn(world, chassis, pose, joint, mount, travel, a, a.column);
  return Object.freeze({ body, joint, travel, ...(column && { column }) });
}

export function checkSteering(world: World, v: Vehicle, active: boolean) {
  const r = v.rack;
  if (!r) return;
  const guide = getJoint(world, r.joint);
  if (
    guide?.type !== 'prismatic' ||
    guide.bodyA !== v.chassis ||
    guide.bodyB !== r.body ||
    (!r.column && !guide.servo) ||
    guide.axisSpring ||
    !guide.limits ||
    getBodyType(world, r.body) !== 'dynamic'
  )
    throw new RangeError('steering rack is missing or detached');
  if (r.column) checkColumn(world, v, r.column, active);
  if (active && !isBodyEnabled(world, r.body)) throw new RangeError('disabled steering rack');
  for (const s of v.struts!.slice(0, 2)) {
    const rod = s.tieRod && getJoint(world, s.tieRod.joint);
    if (
      rod?.type !== 'distance' ||
      rod.bodyA !== r.body ||
      rod.bodyB !== s.body ||
      rod.motor ||
      rod.servo ||
      rod.axisSpring ||
      rod.limits
    )
      throw new RangeError('steering tie rod is missing, modified or detached');
  }
}

/** After input and assembly checks, leave live tuning unchanged. */
export function commandRack(world: World, vehicle: Vehicle, input: number) {
  const rack = vehicle.rack!;
  if (rack.column) return commandColumn(world, vehicle, rack.column, input * rack.travel);
  const drive = getJoint(world, rack.joint)!.servo!;
  const target = input * rack.travel;
  if (target !== drive.target)
    setJointServo(world, rack.joint, target, drive.stiffness, drive.damping, drive.maxEffort);
}

export function heading(pose: Pose, upright: Pose) {
  const f = directionToLocal(pose, directionToWorld(upright, [0, 0, 1]));
  return Math.atan2(f[0]!, f[2]!);
}

export function steeringMoment(
  upright: Pose,
  tie: VehicleTieRod,
  point: Vec,
  force: Vec,
  couple: Vec
) {
  const pivot = pointToWorld(upright, tie.kingpin);
  const axis = directionToWorld(upright, [0, 1, 0]);
  return dot(axis, add(cross(sub(point, pivot), force), couple));
}

export function steeringState(world: World, v: Vehicle): VehicleSteeringState {
  const rack = v.rack!,
    pose = bodyPose(world, v.chassis);
  const { position, speed } = getJointCoordinate(world, rack.joint);
  const c = rack.column;
  const pinion = c && getJointCoordinate(world, c.pinionJoint);
  const column = c && columnState(world, v, c, position, pinion!.position);
  const target = column ? column.ratio * column.target : getJoint(world, rack.joint)!.servo!.target;
  const x = directionToWorld(pose, [1, 0, 0]);
  const motor = getJointReaction(world, rack.joint, c ? 'mimic' : 'motor').force;
  const axis = unit(motor, 1e-12);
  const along = axis ? (dot(x, axis) < 0 ? scale(axis, -1) : axis) : x;
  const force = dot(along, motor);
  const stopForce = dot(along, sub(getJointReaction(world, rack.joint).force, motor));
  const ratio = Math.sign(rack.travel) * v.options.suspension!.steering!.pinionRadius;
  function rod(s: VehicleStrut): VehicleTieRodState {
    const joint = getJoint(world, s.tieRod!.joint)!;
    const carrier = bodyPose(world, s.body);
    const axis = directionToWorld(carrier, [0, 1, 0]);
    const pivot = pointToWorld(carrier, s.tieRod!.kingpin);
    const inner = pointToWorld(bodyPose(world, rack.body), joint.localAnchorA);
    const outer = pointToWorld(carrier, joint.localAnchorB);
    const force = getJointReaction(world, s.tieRod!.joint).force;
    return {
      angle: heading(pose, carrier),
      speed: dot(
        axis,
        sub(getAngularVelocity(world, s.body), getAngularVelocity(world, v.chassis))
      ),
      inner,
      outer,
      pivot,
      axis,
      error: length(sub(outer, inner)) - joint.restLength,
      force,
      torque: dot(axis, cross(sub(outer, pivot), force)),
    };
  }
  const left = rod(v.struts![0]!),
    right = rod(v.struts![1]!);
  const toe = left.angle - right.angle;
  // A wheel's perpendicular meets the rear axle at x + (z + L/2) cot(yaw).
  // Clear both sine denominators to keep the residual regular at straight ahead.
  const hub = (i: number) => pointToLocal(pose, bodyPose(world, v.struts![i]!.body).position);
  const l = hub(0),
    r = hub(1),
    L = v.options.wheelbase;
  const sl = Math.sin(left.angle),
    sr = Math.sin(right.angle);
  const closure =
    ((l[0]! - r[0]!) * sl * sr +
      (l[2]! + L / 2) * Math.cos(left.angle) * sr -
      (r[2]! + L / 2) * Math.cos(right.angle) * sl) /
    L;
  return {
    body: rack.body,
    joint: rack.joint,
    travel: rack.travel,
    ...(column && { column }),
    position,
    speed,
    target,
    force,
    stopForce,
    tieForce: -dot(along, add(left.force, right.force)),
    pinionAngle: pinion?.position ?? position / ratio,
    pinionSpeed: pinion?.speed ?? speed / ratio,
    pinionTorque: force * ratio,
    left,
    right,
    toe,
    ackermannError: closure,
  };
}
