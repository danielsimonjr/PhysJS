/** Front steering through a rack or Pitman arm and two rigid tie rods. */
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
import {
  checkedPitman,
  checkPitman,
  mountPitman,
  pitmanState,
  type VehiclePitman,
  type VehiclePitmanOptions,
  type VehiclePitmanState,
} from './vehicle-pitman';
import type { VehicleMacPhersonOptions } from './vehicle-macpherson';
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
  /** Kingpin line [outboard,forward] from the nominal hub in m. Keep [0,0] with frontMacPherson. */
  readonly kingpin?: readonly number[];
  /** Assembly toe-in in radians per front wheel. Default zero. */
  readonly toe?: number;
  /** Optional inertial handwheel, torsion bar, pinion and electric assist. */
  readonly column?: VehicleColumnOptions;
  /** Replace the translating rack with a centre link, sector arm and idler. */
  readonly pitman?: VehiclePitmanOptions;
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
  /** Translating rack or swinging centre link. */
  readonly body: BodyHandle;
  /** Prismatic rack guide or rotary Pitman pivot. */
  readonly joint: JointHandle;
  readonly pitman?: VehiclePitman;
  /** Signed rack displacement or Pitman arc length for steering input +1, in m. */
  readonly travel: number;
  readonly column?: VehicleSteeringColumn;
}
export interface VehicleTieRod {
  readonly joint: JointHandle;
  /** A point on the kingpin line, in carrier coordinates. */
  readonly kingpin: readonly number[];
  /** Optional chassis-local upper end of a moving MacPherson steering axis. */
  readonly upper?: Vec;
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
  readonly pitman?: VehiclePitmanState;
  /** Rack travel or Pitman arc length, target (m) and speed (m/s). */
  readonly position: number;
  readonly target: number;
  readonly speed: number;
  /** Drive and end-stop effort conjugate to rack displacement or arm arc length, in N. */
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
    'pitman',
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
    ...(a.pitman !== undefined && { pitman: checkedPitman(a.pitman) }),
    ...(a.column !== undefined && {
      column: checkedColumn(a.column, a.pitman ? undefined : a.span),
    }),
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

// Hold the lower ball fixed. The outer eye traces a circle about the
// instantaneous steering line. Solve the rod-distance equation on the
// neutral branch, including vertical displacement of the steered eye.
function spatialTravel(a: Steering, o: VehicleOptions, s?: VehicleMacPhersonOptions) {
  if (s && a.kingpin.some((x) => x !== 0))
    throw new RangeError('MacPherson steering uses the actual lower ball and top mount');
  if (Math.abs(a.toe) >= Math.PI / 2) throw new RangeError('toe outside forward wheel range');
  const ball = s?.lower.ball ?? [a.kingpin[0]!, 0, a.kingpin[1]!];
  const n = s ? unit(sub(s.mount, ball))! : [0, 1, 0];
  const center = add(ball, scale(n, dot(n, sub(a.arm, ball))));
  const r = sub(a.arm, center),
    t = cross(n, r);
  const inner = [(a.span - o.track) / 2, a.mount[0]!, a.mount[1]!];
  const arm = sub(a.arm, inner),
    rod2 = dot(arm, arm),
    r2 = dot(r, r);
  const d = sub(inner, center),
    B0 = dot(d, t);
  if (!(inner[0]! < ball[0]! && arm[0]! > 0 && Math.abs(B0) > 1e-10 * Math.sqrt(rod2 * r2)))
    throw new RangeError('expected inboard rack eyes and positive steering leverage');
  const forward = [-Math.sin(a.toe), 0, Math.cos(a.toe)];
  const parallel = scale(n, dot(n, forward)),
    x = sub(forward, parallel),
    y = cross(n, x);
  const lever = a.pitman?.lever;
  const angle = (q: number) => {
    // A parallel centre link follows the two equal arms in XZ.
    const dx = lever ? lever * Math.sin(q / lever) : q;
    const dz = lever ? 2 * lever * Math.sin(q / (2 * lever)) ** 2 : 0;
    const v = [d[0]! + dx, d[1]!, d[2]! + dz];
    const A = dot(v, r),
      B = dot(v, t),
      C = (r2 + dot(v, v) - rod2) / 2;
    const c = C / Math.hypot(A, B);
    if (!(Math.abs(c) < 1 - 1e-12)) return NaN;
    const phase = Math.atan2(B, A) - Math.sign(B0) * Math.acos(c);
    const component = (k: number) =>
      parallel[k]! + Math.cos(phase) * x[k]! + Math.sin(phase) * y[k]!;
    if (
      component(2) <= 0 ||
      arm[0]! + r[0]! * (Math.cos(phase) - 1) + t[0]! * Math.sin(phase) - dx <= 0
    )
      return NaN;
    return Math.atan2(component(0), component(2));
  };
  const sign = -Math.sign(B0);
  const mean = (q: number) => (angle(sign * q) - angle(-sign * q)) / 2;
  // Find the first crossing or the first loss of reach. Reject an
  // unreachable target even if a disconnected solution exists beyond it.
  let lo = 0,
    hi = 0;
  // Stay short of the straight-arm toggle on a Pitman drive.
  const range = lever ? lever * (Math.PI / 2 - 1e-6) : arm[0]!;
  for (let i = 1; i <= 64; i++) {
    hi = (range * i) / 64;
    const heading = mean(hi);
    if (!Number.isFinite(heading) || heading >= o.maxSteer) break;
    lo = hi;
  }
  for (let i = 0; i < 55; i++) {
    const q = (lo + hi) / 2;
    if (mean(q) < o.maxSteer) lo = q;
    else hi = q;
  }
  const travel = sign * lo;
  if (
    travel === 0 ||
    !(Math.abs(mean(lo) - o.maxSteer) < 1e-9) ||
    !Number.isFinite(travel / a.pinionRadius) ||
    !Number.isFinite(a.maxForce * a.pinionRadius)
  )
    throw new RangeError('maxSteer exceeds steering linkage travel');
  return travel;
}

// With suspension held at assembly, a rod and steering arm form a triangle
// in XZ. Follow the branch containing neutral, staying short of either toggle.
// Keep the full-scale mean yaw equal to maxSteer for any feasible geometry.
export function rackTravel(a: Steering, o: VehicleOptions, strut?: VehicleMacPhersonOptions) {
  if (strut || a.pitman) return spatialTravel(a, o, strut);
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
  const sector = a.pitman && mountPitman(world, chassis, pose, body, mount, stroke, a, a.pitman);
  const joint =
    sector?.joint ??
    addJoint(world, {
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
    const kingpin = strut.frontStrut
      ? Object.freeze([...getJoint(world, strut.frontStrut.lower.ball)!.localAnchorB])
      : Object.freeze(pointToLocal(bodyPose(world, strut.body), pivot));
    const upper =
      strut.frontStrut && Object.freeze([...getJoint(world, strut.frontStrut.top)!.localAnchorA]);
    const tie = addJoint(world, {
      type: 'distance',
      bodyA: body,
      bodyB: strut.body,
      anchorA: pointToWorld(pose, add(mount, [(side * a.span) / 2, 0, 0])),
      anchorB: pointToWorld(pose, add(hub, [side * a.arm[0]!, a.arm[1]!, a.arm[2]!])),
    });
    struts[i] = Object.freeze({
      ...strut,
      tieRod: Object.freeze({ joint: tie, kingpin, ...(upper && { upper }) }),
    });
  }
  const column = a.column && mountColumn(world, chassis, pose, joint, mount, travel, a, a.column);
  return Object.freeze({
    body,
    joint,
    travel,
    ...(sector && { pitman: sector.pitman }),
    ...(column && { column }),
  });
}

export function checkSteering(world: World, v: Vehicle, active: boolean) {
  const r = v.rack;
  if (!r) return;
  const guide = getJoint(world, r.joint);
  if (
    guide?.type !== (r.pitman ? 'hinge' : 'prismatic') ||
    guide.bodyA !== v.chassis ||
    guide.bodyB !== (r.pitman?.arm ?? r.body) ||
    (!r.column && !guide.servo) ||
    guide.axisSpring ||
    !guide.limits ||
    getBodyType(world, r.body) !== 'dynamic'
  )
    throw new RangeError('steering rack is missing or detached');
  if (r.pitman) checkPitman(world, v.chassis, r.body, r.pitman, active);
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
  const target = (input * rack.travel) / (rack.pitman?.lever ?? 1);
  if (target !== drive.target)
    setJointServo(world, rack.joint, target, drive.stiffness, drive.damping, drive.maxEffort);
}

export function heading(pose: Pose, upright: Pose) {
  const f = directionToLocal(pose, directionToWorld(upright, [0, 0, 1]));
  return Math.atan2(f[0]!, f[2]!);
}

function steeringAxis(chassis: Pose, upright: Pose, tie: VehicleTieRod, pivot: Vec) {
  if (!tie.upper) return directionToWorld(upright, [0, 1, 0]);
  const n = unit(sub(pointToWorld(chassis, tie.upper), pivot), 1e-9);
  if (!n) throw new RangeError('collapsed steering axis');
  return n;
}

export function steeringMoment(
  chassis: Pose,
  upright: Pose,
  tie: VehicleTieRod,
  point: Vec,
  force: Vec,
  couple: Vec
) {
  const pivot = pointToWorld(upright, tie.kingpin);
  const axis = steeringAxis(chassis, upright, tie, pivot);
  return dot(axis, add(cross(sub(point, pivot), force), couple));
}

export function steeringState(world: World, v: Vehicle): VehicleSteeringState {
  const rack = v.rack!,
    pose = bodyPose(world, v.chassis);
  const q = getJointCoordinate(world, rack.joint);
  const lever = rack.pitman?.lever ?? 1;
  const position = q.position * lever,
    speed = q.speed * lever;
  const c = rack.column;
  const pinion = c && getJointCoordinate(world, c.pinionJoint);
  const column = c && columnState(world, v, c, position, pinion!.position);
  const target = column
    ? column.ratio * column.target
    : getJoint(world, rack.joint)!.servo!.target * lever;
  const lateral = directionToWorld(pose, [1, 0, 0]);
  const x = rack.pitman ? directionToWorld(pose, [0, -1, 0]) : lateral;
  const effort = rack.pitman ? 'torque' : 'force';
  const motor = getJointReaction(world, rack.joint, c ? 'mimic' : 'motor')[effort];
  const axis = unit(motor, 1e-12);
  const along = axis ? (dot(x, axis) < 0 ? scale(axis, -1) : axis) : x;
  const drive = dot(along, motor);
  const stops = dot(along, sub(getJointReaction(world, rack.joint)[effort], motor));
  const force = drive / lever,
    stopForce = stops / lever;
  const pitman =
    rack.pitman &&
    pitmanState(world, pose, rack.body, rack.joint, rack.pitman, q.position, q.speed, drive, stops);
  const ratio = Math.sign(rack.travel) * v.options.suspension!.steering!.pinionRadius;
  function rod(s: VehicleStrut): VehicleTieRodState {
    const joint = getJoint(world, s.tieRod!.joint)!;
    const carrier = bodyPose(world, s.body);
    const pivot = pointToWorld(carrier, s.tieRod!.kingpin);
    const axis = steeringAxis(pose, carrier, s.tieRod!, pivot);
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
    ...(pitman && { pitman }),
    ...(column && { column }),
    position,
    speed,
    target,
    force,
    stopForce,
    tieForce: -dot(pitman ? lateral : along, add(left.force, right.force)),
    pinionAngle: pinion?.position ?? position / ratio,
    pinionSpeed: pinion?.speed ?? speed / ratio,
    pinionTorque: force * ratio,
    left,
    right,
    toe,
    ackermannError: closure,
  };
}
