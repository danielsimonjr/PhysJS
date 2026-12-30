/** Pivoting track idler tied to the adjacent torsion arm by a prescribed-length actuator. */
import type { BodyHandle, JointHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import type { TrackWheel } from './articulated-track';
import type { TrackArm, armGeometry } from './track-arm';
import { bodyPose, directionToWorld, pointToWorld, type Pose } from './collision/pose';
import { add, cross, dot, length, scale, sub, unit } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointCoordinate,
  getJointReaction,
  replaceJoint,
} from './joints/joints';
import { addBody, getAngularVelocity } from './world/bodies';
import { readValue } from './world/validate';

/** All assembly offsets including the road arm eye refer to the original idler hub in chassis XYZ (m). */
export interface TrackDistanceIdlerOptions {
  readonly pivot: NumericInput;
  readonly center: NumericInput;
  /** Lower and upper pitch stops from the assembly orientation, rad. */
  readonly limits: NumericInput;
  /** Carrier and wheel masses and principal inertias, kg and kg m². */
  readonly mass: number;
  readonly inertia: NumericInput;
  readonly wheelMass?: number;
  readonly wheelInertia?: NumericInput;
  /** The actuator joins the last road arm to the idler carrier. Omit both
   * distance and duration to lock the rod at its assembled length. */
  readonly tensioner: {
    readonly arm: NumericInput;
    readonly carrier: NumericInput;
    /** Target eye separation in metres. */
    readonly distance?: number;
    /** Time to reach that separation at constant speed, seconds. */
    readonly duration?: number;
  };
}
export interface TrackDistanceIdler {
  readonly body: BodyHandle;
  readonly pivot: JointHandle;
  readonly tensioner: JointHandle;
  readonly arm: TrackArm;
  readonly wheel: TrackWheel;
  /** Stroke reachable over the entire road arm sweep, in metres. */
  readonly range: readonly [number, number];
}
export interface TrackDistanceIdlerState {
  /** Idler carrier pitch and rate relative to chassis +X, in rad and rad/s. */
  readonly angle: number;
  readonly speed: number;
  /** Wheel spin relative to the idler carrier, in rad/s. */
  readonly spinSpeed: number;
  /** Pivot and bearing wrenches on carrier and wheel in world N and N m. */
  readonly pivot: { readonly force: number[]; readonly torque: number[] };
  readonly bearing: { readonly force: number[]; readonly torque: number[] };
  readonly tensioner: {
    /** Eye separation, rate, current prescribed length, final target and remaining seconds. */
    readonly length: number;
    readonly speed: number;
    readonly prescribed: number;
    readonly distance: number;
    readonly remaining: number;
    /** Last step's mean world force at the carrier eye. The arm receives its opposite. */
    readonly reaction: readonly number[];
    /** Axial force in N, positive for compression. */
    readonly force: number;
    /** Current signed pitch moments from the force on the idler and the road arm, N m. */
    readonly carrierTorque: number;
    readonly armTorque: number;
  };
}

function rotateX(v: number[], angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return [v[0]!, c * v[1]! - s * v[2]!, s * v[1]! + c * v[2]!];
}

// Extremal distances from a fixed point to a swept eye occur at a
// stop or when the two radial vectors are collinear in the YZ plane.
function extrema(
  reference: number[],
  v: number[],
  limits: number[],
  measure: (x: number[]) => number
) {
  const phase = Math.atan2(
    v[1]! * reference[2]! - v[2]! * reference[1]!,
    v[1]! * reference[1]! + v[2]! * reference[2]!
  );
  const lo = limits[0]!,
    hi = limits[1]!;
  const values = [lo, hi, phase - Math.PI, phase, phase + Math.PI]
    .filter((a) => a >= lo && a <= hi)
    .map((a) => measure(rotateX(v, a)));
  return [Math.min(...values), Math.max(...values)] as const;
}
function command(
  range: readonly [number, number],
  initial: number,
  distance: number,
  duration: number
) {
  scalar('idler distance', distance);
  scalar('idler duration', duration);
  if (
    distance < range[0] ||
    distance > range[1] ||
    !Number.isFinite((distance - initial) / duration)
  )
    throw new RangeError('idler rod travel out of reach');
  return { initial, distance, duration, elapsed: 0 };
}
export function distanceIdlerGeometry(
  o: TrackDistanceIdlerOptions,
  arm: ReturnType<typeof armGeometry>,
  spacing: number,
  drop: number
) {
  fields('distance idler', o, [
    'pivot',
    'center',
    'limits',
    'mass',
    'inertia',
    'wheelMass',
    'wheelInertia',
    'tensioner',
  ]);
  const pivot = vector('idler pivot', o.pivot),
    center = vector('idler centre', o.center);
  const limits = readValue('idler pitch limits', o.limits, { components: 2, rule: 'finite' });
  const lo = limits[0]!,
    hi = limits[1]!;
  if (
    lo < -Math.PI / 2 ||
    hi > Math.PI / 2 ||
    lo > 0 ||
    hi < 0 ||
    lo === hi ||
    Math.hypot(pivot[1]!, pivot[2]!) < 1e-8
  )
    throw new RangeError('expected an offset idler pivot and stops within ±π/2 containing zero');
  const moments = (v: NumericInput) =>
    readValue('idler inertia', v, { components: 3, rule: 'positive' });
  const mass = scalar('idler carrier mass', o.mass),
    inertia = moments(o.inertia);
  const wheelMass = o.wheelMass === undefined ? undefined : scalar('idler wheel mass', o.wheelMass);
  const wheelInertia = o.wheelInertia === undefined ? undefined : moments(o.wheelInertia);
  const t = o.tensioner;
  fields('idler tensioner', t, ['arm', 'carrier', 'distance', 'duration']);
  const moving = vector('idler eye', t.carrier),
    other = vector('road arm eye', t.arm);
  const initial = scalar('idler eye separation', length(sub(moving, other)));
  const armPivot = add(arm.pivot, [0, -drop, -spacing]);
  const r = sub(moving, pivot),
    u = sub(other, armPivot);
  const axis = [1, 0, 0],
    axial = sub(other, pivot);
  // The drive lever must not change sign as either arm rotates. Bound
  // the road eye displacement by the longest chord of its permitted arc.
  const [min, max] = extrema(axial, cross(axis, r), limits, (v) => dot(axial, v));
  const maxShift =
    2 * Math.hypot(u[1]!, u[2]!) * Math.sin(Math.max(-arm.limits[0]!, arm.limits[1]!) / 2);
  const margin = Math.hypot(r[1]!, r[2]!) * (maxShift + 1e-8);
  if (Math.hypot(u[1]!, u[2]!) < 1e-8 || !(min > margin || max < -margin))
    throw new RangeError('idler linkage may reach a toggle or has an eye on its pivot');
  const lengths = (angle: number) => {
    const center = sub(add(pivot, rotateX(r, angle)), armPivot);
    return extrema(center, u, arm.limits, (v) => length(sub(center, v)));
  };
  const a = lengths(lo),
    b = lengths(hi);
  const range = [Math.min(a[1], b[1]), Math.max(a[0], b[0])] as const;
  if (!(range[0] > 0 && initial >= range[0] && initial <= range[1]))
    throw new RangeError('idler stroke cannot accommodate the arm sweep');
  const ramp =
    t.distance === undefined && t.duration === undefined
      ? { initial, distance: initial, duration: 0, elapsed: 0 }
      : command(range, initial, t.distance!, t.duration!);
  const [back] = extrema([0, 0, 1], scale(pivot, -1), limits, (v) => v[2]! + pivot[2]!);
  return {
    center,
    pivot,
    limits,
    back,
    mass,
    inertia,
    wheelInertia,
    wheelMass,
    moving,
    other,
    initial,
    range,
    ramp,
  };
}

export function mountDistanceIdler(
  w: World,
  chassis: BodyHandle,
  pose: Pose,
  origin: number[],
  o: ReturnType<typeof distanceIdlerGeometry>,
  arm: TrackArm,
  wheelOn: (body: BodyHandle) => TrackWheel
): TrackDistanceIdler {
  const point = (offset: number[]) => add(origin, directionToWorld(pose, offset));
  const position = point(o.center);
  const body = addBody(w, {
    type: 'dynamic',
    mass: o.mass,
    inertia: o.inertia,
    position,
    rotation: pose.rotation,
    linearVelocity: velocityAtPoint(w, chassis, position),
    angularVelocity: getAngularVelocity(w, chassis),
  });
  const pivot = addJoint(w, {
    bodyA: chassis,
    bodyB: body,
    type: 'hinge',
    anchorA: point(o.pivot),
    axis: directionToWorld(pose, [1, 0, 0]),
    limits: o.limits,
  });
  const wheel = wheelOn(body);
  const tensioner = addJoint(w, {
    bodyA: arm.body,
    bodyB: body,
    type: 'distance',
    anchorA: point(o.other),
    anchorB: point(o.moving),
    restLength: o.initial,
  });
  for (const h of [arm.pivot, arm.shock, arm.wheel.axle, pivot, wheel.axle, tensioner]) {
    if (h !== undefined)
      replaceJoint(w, h, {
        ...getJoint(w, h)!,
        trackIdler: body,
        ...(h === tensioner && { idlerRamp: o.ramp }),
      });
  }
  return { body, pivot, wheel, tensioner, arm, range: o.range };
}

function linked(w: World, idler: TrackDistanceIdler) {
  const rod = getJoint(w, idler.tensioner),
    pivot = getJoint(w, idler.pivot),
    arm = getJoint(w, idler.arm.pivot),
    bearing = getJoint(w, idler.wheel.axle);
  if (
    !rod?.idlerRamp ||
    rod.bodyA !== idler.arm.body ||
    rod.bodyB !== idler.body ||
    rod.motor ||
    rod.servo ||
    rod.limits ||
    pivot?.type !== 'hinge' ||
    pivot.bodyB !== idler.body ||
    arm?.bodyB !== idler.arm.body ||
    arm.bodyA !== pivot.bodyA ||
    bearing?.bodyA !== idler.body ||
    bearing.bodyB !== idler.wheel.body ||
    getJoint(w, idler.arm.wheel.axle)?.bodyB !== idler.arm.wheel.body
  )
    throw new RangeError('expected a live pivoted idler linked to a road arm');
  return { rod, pivot, arm, ramp: rod.idlerRamp };
}

/** Begin a constant-rate motion from the actual separation, then hold the final length. */
export function setTrackIdlerDistance(
  w: World,
  idler: TrackDistanceIdler,
  distance: number,
  duration: number
): void {
  const { rod } = linked(w, idler);
  const initial = getJointCoordinate(w, idler.tensioner).position;
  const ramp = command(idler.range, initial, distance, duration);
  replaceJoint(w, idler.tensioner, { ...rod, restLength: initial, idlerRamp: ramp });
}

/** Read the geometry and world reactions of the prescribed idler linkage. */
export function getTrackDistanceIdlerState(
  w: World,
  idler: TrackDistanceIdler
): TrackDistanceIdlerState {
  const { rod, pivot, arm, ramp } = linked(w, idler);
  const { position: angle, speed } = getJointCoordinate(w, idler.pivot);
  const separation = getJointCoordinate(w, idler.tensioner);
  const pa = pointToWorld(bodyPose(w, rod.bodyA), rod.localAnchorA),
    pb = pointToWorld(bodyPose(w, rod.bodyB), rod.localAnchorB);
  const n = unit(sub(pb, pa));
  if (!n) throw new RangeError('idler tensioner eyes coincide');
  const reaction = getJointReaction(w, idler.tensioner).force;
  const chassis = bodyPose(w, pivot.bodyA);
  const moment = (p: number[], joint: typeof pivot, f: number[]) =>
    dot(
      cross(sub(p, pointToWorld(chassis, joint.localAnchorA)), f),
      directionToWorld(chassis, joint.localAxisA)
    );
  return {
    angle,
    speed,
    spinSpeed: getJointCoordinate(w, idler.wheel.axle).speed,
    pivot: getJointReaction(w, idler.pivot),
    bearing: getJointReaction(w, idler.wheel.axle),
    tensioner: {
      length: separation.position,
      speed: separation.speed,
      prescribed: rod.restLength,
      distance: ramp.distance,
      remaining: ramp.duration - ramp.elapsed,
      reaction,
      force: dot(reaction, n),
      carrierTorque: moment(pb, pivot, reaction),
      armTorque: moment(pa, arm, scale(reaction, -1)),
    },
  };
}
