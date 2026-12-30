/** Independent torsion-bar road wheel carriers. */
import type { BodyHandle, JointHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld, type Pose } from './collision/pose';
import { add, cross, dot, length, scale, sub, unit } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import {
  addJoint,
  getJoint,
  getJointCoordinate,
  getJointReaction,
  setJointServo,
} from './joints/joints';
import { addBody, getAngularVelocity } from './world/bodies';
import { readValue } from './world/validate';
import type { TrackWheel } from './articulated-track';

/** All offsets are from the assembled road wheel centre, in chassis axes. */
export interface TrackArmOptions {
  /** Pivot and centre of mass positions in metres. The pivot axis is chassis +X. */
  readonly pivot: NumericInput;
  readonly center: NumericInput;
  /** Carrier mass and principal moments in the assembled chassis axes, kg and kg m². */
  readonly mass: number;
  readonly inertia: NumericInput;
  /** Bar rate, rotational damping and initial signed torque (N m/rad, N m s/rad, N m). */
  readonly stiffness: number;
  readonly damping?: number;
  readonly preload?: number;
  /** Lower and upper pitch stops in radians from the assembled position. */
  readonly limits: NumericInput;
  /** Optional separate linear shock. Positive speed means increasing length. */
  readonly shock?: {
    readonly chassis: NumericInput;
    readonly arm: NumericInput;
    /** Viscous damping in N s/m. */
    readonly damping: number;
  };
}

export interface TrackArm {
  readonly body: BodyHandle;
  readonly pivot: JointHandle;
  readonly wheel: TrackWheel;
  readonly shock?: JointHandle;
}

export interface TrackArmState {
  /** Rotation about chassis +X relative to the assembled arm, rad and rad/s. */
  readonly angle: number;
  readonly speed: number;
  /** Previous step's hinge reaction on the arm in world axes, N and N m. */
  readonly force: number[];
  readonly torque: number[];
  /** Entered preload and last applied bar and stop torques (N m). */
  readonly preload: number;
  readonly springTorque: number;
  readonly stopTorque: number;
  /** Current bar strain energy (J) and rotational damping dissipation rate (W). */
  readonly elasticEnergy: number;
  readonly dampingPower: number;
  readonly shock?: {
    /** Length in m, extension rate in m/s and signed moment arm in m. */
    readonly length: number;
    readonly speed: number;
    readonly lever: number;
    /** Current constitutive force (N, compression positive) and its pitch moment (N m). */
    readonly force: number;
    readonly torque: number;
    readonly dampingPower: number;
    /** Last step's mean force on the carrier at the shock eye (world N). */
    readonly reaction: number[];
  };
}

function target(torque: number, stiffness: number) {
  const offset = scalar('arm preload', torque, 'finite') / stiffness;
  if (
    Math.abs(offset) >= Math.PI ||
    (torque !== 0 && !offset) ||
    !Number.isFinite(stiffness * offset)
  )
    throw new RangeError('arm rest angle must be representable within ±π');
  return offset;
}

// Extrema of a cos(t) + b sin(t) over the full stop interval, including
// an interior turning point. Both components of the wheel arc need clearance.
function bounds(a: number, b: number, lo: number, hi: number) {
  const values = [a, a * Math.cos(lo) + b * Math.sin(lo), a * Math.cos(hi) + b * Math.sin(hi)];
  const t = Math.atan2(b, a);
  for (const angle of [t - Math.PI, t, t + Math.PI])
    if (angle > lo && angle < hi) values.push(a * Math.cos(angle) + b * Math.sin(angle));
  return [Math.min(...values) - a, Math.max(...values) - a] as const;
}

function shockGeometry(shock: TrackArmOptions['shock'], pivot: number[], lo: number, hi: number) {
  if (shock === undefined) return;
  fields('track shock', shock, ['chassis', 'arm', 'damping']);
  const chassis = vector('chassis eye', shock.chassis),
    arm = vector('arm eye', shock.arm);
  const damping = scalar('shock damping', shock.damping);
  const a = sub(chassis, pivot),
    b = sub(arm, pivot);
  // Closest eye separation is at one end or where the radial projections align.
  const phase = Math.atan2(b[1]! * a[2]! - b[2]! * a[1]!, b[1]! * a[1]! + b[2]! * a[2]!);
  const radius = Math.hypot(b[1]!, b[2]!);
  if (!radius || !Math.hypot(a[1]!, a[2]!))
    throw new RangeError('track shock eyes must be off the pivot axis');
  for (const t of [lo, hi, Math.min(hi, Math.max(lo, phase))]) {
    const gap = Math.hypot(
      a[0]! - b[0]!,
      a[1]! - b[1]! * Math.cos(t) + b[2]! * Math.sin(t),
      a[2]! - b[1]! * Math.sin(t) - b[2]! * Math.cos(t)
    );
    if (!Number.isFinite(gap) || gap < 1e-8) throw new RangeError('track shock eyes can coincide');
  }
  return { chassis, arm, damping };
}

export function armGeometry(o: TrackArmOptions) {
  fields('track arm', o, [
    'pivot',
    'center',
    'mass',
    'inertia',
    'stiffness',
    'damping',
    'preload',
    'limits',
    'shock',
  ]);
  const pivot = vector('arm pivot', o.pivot);
  const center = vector('arm centre', o.center);
  const mass = scalar('arm mass', o.mass);
  const inertia = readValue('arm inertia', o.inertia, { components: 3, rule: 'positive' });
  const limits = readValue('arm limits', o.limits, { components: 2, rule: 'finite' });
  const lo = limits[0]!,
    hi = limits[1]!;
  if (lo < -Math.PI / 2 || hi > Math.PI / 2 || lo > 0 || hi < 0 || lo === hi)
    throw new RangeError('expected an arm travel interval within ±π/2 containing zero');
  const y = -pivot[1]!,
    z = -pivot[2]!;
  if (Math.hypot(y, z) < 1e-8)
    throw new RangeError('track arm needs a wheel offset from its pivot');
  const [, rise] = bounds(y, -z, lo, hi);
  const [back, forward] = bounds(z, y, lo, hi);
  const stiffness = scalar('arm stiffness', o.stiffness);
  const damping = o.damping === undefined ? 0 : scalar('arm damping', o.damping, 'nonNegative');
  const rest = target(o.preload === undefined ? 0 : o.preload, stiffness);
  return {
    pivot,
    center,
    mass,
    inertia,
    limits,
    rise,
    back,
    forward,
    stiffness,
    damping,
    rest,
    shock: shockGeometry(o.shock, pivot, lo, hi),
  };
}

export function mountTrackArm(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  origin: number[],
  o: ReturnType<typeof armGeometry>
) {
  const point = (offset: number[]) => add(origin, directionToWorld(pose, offset));
  const position = point(o.center);
  const body = addBody(world, {
    type: 'dynamic',
    position,
    rotation: pose.rotation,
    mass: o.mass,
    inertia: o.inertia,
    linearVelocity: velocityAtPoint(world, chassis, position),
    angularVelocity: getAngularVelocity(world, chassis),
  });
  const base = { bodyA: chassis, bodyB: body };
  const pivot = addJoint(world, {
    ...base,
    type: 'hinge',
    anchorA: point(o.pivot),
    axis: directionToWorld(pose, [1, 0, 0]),
    limits: o.limits,
    motorStiffness: o.stiffness,
    motorDamping: o.damping,
    motorTarget: o.rest,
    maxMotorTorque: Number.MAX_VALUE,
  });
  if (!o.shock) return { body, pivot };
  const shock = addJoint(world, {
    ...base,
    type: 'distance',
    anchorA: point(o.shock.chassis),
    anchorB: point(o.shock.arm),
    motorStiffness: 0,
    motorDamping: o.shock.damping,
    motorTarget: length(sub(o.shock.chassis, o.shock.arm)),
    maxMotorForce: Number.MAX_VALUE,
  });
  return { body, pivot, shock };
}

function armJoint(world: World, arm: TrackArm) {
  const pivot = getJoint(world, arm.pivot);
  const axle = getJoint(world, arm.wheel.axle);
  if (
    pivot?.type !== 'hinge' ||
    pivot.bodyB !== arm.body ||
    !pivot.servo ||
    !pivot.limits ||
    axle?.type !== 'hinge' ||
    axle.bodyA !== arm.body ||
    axle.bodyB !== arm.wheel.body
  )
    throw new RangeError('expected a live track arm and wheel');
  return pivot;
}

/** Change the torsion-bar preload without moving the carrier or changing its speed. */
export function setTrackArmPreload(world: World, arm: TrackArm, torque: number): void {
  const servo = armJoint(world, arm).servo!;
  setJointServo(
    world,
    arm.pivot,
    target(torque, servo.stiffness),
    servo.stiffness,
    servo.damping,
    servo.maxEffort
  );
}

/** Inspect the suspended wheel carrier and its optional off-axis shock. */
export function getTrackArmState(world: World, arm: TrackArm): TrackArmState {
  const j = armJoint(world, arm);
  const { position: angle, speed } = getJointCoordinate(world, arm.pivot);
  const { force, torque } = getJointReaction(world, arm.pivot);
  const motor = getJointReaction(world, arm.pivot, 'motor').torque;
  const axis = directionToWorld(bodyPose(world, j.bodyA), j.localAxisA);
  const n = unit(motor, 1e-12);
  const dir = n ? (dot(n, axis) < 0 ? scale(n, -1) : n) : axis;
  const { target, stiffness, damping } = j.servo!;
  const base = {
    angle,
    speed,
    force,
    torque,
    preload: stiffness * target,
    springTorque: dot(dir, motor),
    stopTorque: dot(dir, sub(torque, motor)),
    elasticEnergy: 0.5 * stiffness * (angle - target) ** 2,
    dampingPower: damping * speed ** 2,
  };
  if (arm.shock === undefined) return base;
  const d = getJoint(world, arm.shock);
  if (
    d?.type !== 'distance' ||
    d.bodyB !== arm.body ||
    d.bodyA !== j.bodyA ||
    !d.servo ||
    d.servo.stiffness !== 0
  )
    throw new RangeError('expected a live track arm damper');
  const body = bodyPose(world, arm.body);
  const a = pointToWorld(bodyPose(world, d.bodyA), d.localAnchorA);
  const b = pointToWorld(body, d.localAnchorB);
  const line = unit(sub(b, a));
  if (!line) throw new RangeError('collapsed track shock');
  const lever = dot(line, cross(axis, sub(b, pointToWorld(body, j.localAnchorB))));
  const { position: distance, speed: rate } = getJointCoordinate(world, arm.shock);
  const load = -d.servo.damping * rate;
  return {
    ...base,
    shock: {
      length: distance,
      speed: rate,
      lever,
      force: load,
      torque: lever * load,
      dampingPower: d.servo.damping * rate ** 2,
      reaction: getJointReaction(world, arm.shock).force,
    },
  };
}
