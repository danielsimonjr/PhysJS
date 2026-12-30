/** Translating idler carrier with an independent axial tensioner. */
import type { BodyHandle, JointHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import type { TrackWheel } from './articulated-track';
import { bodyPose, directionToWorld, pointToWorld, type Pose } from './collision/pose';
import { add, dot, length, sub, unit } from './collision/vector';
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

/** All offsets are from the idler wheel centre at assembly, in chassis axes (m). */
export interface TrackIdlerOptions {
  /** Carrier centre of mass and location of the guided attachment. */
  readonly center: NumericInput;
  readonly guide: NumericInput;
  /** Positive guide travel follows +Z, pitched toward +Y by this angle in radians. */
  readonly pitch?: number;
  /** Lower and upper travel stops in metres, including zero. */
  readonly limits: NumericInput;
  /** Carrier mass (kg) and principal moments in chassis axes (kg m²). */
  readonly mass: number;
  readonly inertia: NumericInput;
  /** Optional principal moments of the idler in assembled XYZ, using the track wheelMass. */
  readonly wheelInertia?: NumericInput;
  /** Two spring eyes and the axial force law. */
  readonly tensioner: {
    readonly chassis: NumericInput;
    readonly carrier: NumericInput;
    /** Spring stiffness (N/m), damping (N s/m) and initial signed compression force (N). */
    readonly stiffness: number;
    readonly damping?: number;
    readonly preload?: number;
  };
}

export interface TrackIdler {
  readonly body: BodyHandle;
  readonly guide: JointHandle;
  readonly tensioner: JointHandle;
  readonly wheel: TrackWheel;
  /** Assembled tensioner length in metres. */
  readonly initialLength: number;
}

export interface TrackIdlerState {
  /** Travel along the guide and its rate (m, m/s). */
  readonly travel: number;
  readonly speed: number;
  /** Wheel spin relative to the carriage, about +X (rad/s). */
  readonly spinSpeed: number;
  /** Last guide reaction on the carrier (world N and N m), including any stop. */
  readonly force: readonly number[];
  readonly torque: readonly number[];
  readonly stopForce: number;
  /** Last bearing reaction on the wheel, including any axle motor. */
  readonly bearing: { readonly force: readonly number[]; readonly torque: readonly number[] };
  readonly tensioner: {
    /** Eye separation, extension rate and derivative of length with respect to travel. */
    readonly length: number;
    readonly speed: number;
    readonly ratio: number;
    /** Initial axial force, current axial force and current force along the guide (N). */
    readonly preload: number;
    readonly force: number;
    readonly alongGuide: number;
    /** Spring energy (J) and viscous dissipation rate (W). */
    readonly elasticEnergy: number;
    readonly dampingPower: number;
    /** Last applied force on the carrier at its eye, in world N. */
    readonly reaction: readonly number[];
  };
}

function freeLength(initial: number, k: number, load: number) {
  const rest = initial + scalar('idler preload', load, 'finite') / k;
  if ((load !== 0 && rest === initial) || !Number.isFinite((rest - initial) * k))
    throw new RangeError('unrepresentable idler preload');
  return scalar('idler spring free length', rest);
}

export function idlerGeometry(config: TrackIdlerOptions | undefined) {
  if (config === undefined) return;
  fields('idler carrier', config, [
    'center',
    'guide',
    'mass',
    'inertia',
    'wheelInertia',
    'pitch',
    'limits',
    'tensioner',
  ]);
  const center = vector('idler carrier centre', config.center);
  const guide = vector('idler guide', config.guide);
  const mass = scalar('idler carrier mass', config.mass);
  const moments = (v: NumericInput) =>
    readValue('idler inertia', v, { components: 3, rule: 'positive' });
  const inertia = moments(config.inertia);
  const wheelInertia = config.wheelInertia === undefined ? undefined : moments(config.wheelInertia);
  const pitch =
    config.pitch === undefined ? 0 : scalar('idler guide pitch', config.pitch, 'finite');
  if (Math.abs(pitch) >= Math.PI / 2) throw new RangeError('idler guide must point forward');
  const axis = [0, Math.sin(pitch), Math.cos(pitch)];
  const limits = readValue('idler guide limits', config.limits, { components: 2, rule: 'finite' });
  if (limits[0]! > 0 || limits[1]! < 0 || limits[0] === limits[1])
    throw new RangeError('idler travel must include the assembled position');
  const t = config.tensioner;
  fields('idler tensioner', t, ['chassis', 'carrier', 'stiffness', 'damping', 'preload']);
  const fixed = vector('idler chassis eye', t.chassis);
  const moving = vector('idler carrier eye', t.carrier);
  const line = sub(moving, fixed);
  // The projection is affine over the stroke. A positive minimum also
  // rules out coincident eyes and a tensioner crossing dead centre.
  if (dot(line, axis) + limits[0]! <= 1e-8)
    throw new RangeError('idler tensioner must push outward throughout travel');
  const initialLength = scalar('idler assembled eye distance', length(line));
  const stiffness = scalar('idler stiffness', t.stiffness);
  const damping = t.damping === undefined ? 0 : scalar('idler damping', t.damping, 'nonNegative');
  const rest = freeLength(initialLength, stiffness, t.preload === undefined ? 0 : t.preload);
  return {
    center,
    guide,
    mass,
    inertia,
    wheelInertia,
    axis,
    limits,
    back: limits[0]! * axis[2]!,
    fixed,
    moving,
    initialLength,
    stiffness,
    damping,
    rest,
  };
}

export function mountTrackIdler(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  origin: number[],
  o: NonNullable<ReturnType<typeof idlerGeometry>>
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
  const ends = { bodyA: chassis, bodyB: body };
  const guide = addJoint(world, {
    ...ends,
    type: 'prismatic',
    anchorA: point(o.guide),
    axis: directionToWorld(pose, o.axis),
    limits: o.limits,
  });
  const tensioner = addJoint(world, {
    ...ends,
    type: 'distance',
    anchorA: point(o.fixed),
    anchorB: point(o.moving),
    motorStiffness: o.stiffness,
    motorDamping: o.damping,
    motorTarget: o.rest,
    maxMotorForce: Number.MAX_VALUE,
  });
  return { body, guide, tensioner, initialLength: o.initialLength };
}

function connections(w: World, idler: TrackIdler) {
  const guide = getJoint(w, idler.guide),
    actuator = getJoint(w, idler.tensioner),
    axle = getJoint(w, idler.wheel.axle);
  if (
    guide?.type !== 'prismatic' ||
    guide.bodyB !== idler.body ||
    !guide.limits ||
    actuator?.type !== 'distance' ||
    actuator.bodyA !== guide.bodyA ||
    actuator.bodyB !== idler.body ||
    !actuator.servo?.stiffness ||
    axle?.type !== 'hinge' ||
    axle.bodyA !== idler.body ||
    axle.bodyB !== idler.wheel.body
  )
    throw new RangeError('expected a live guided idler carrier');
  return { guide, actuator, servo: actuator.servo };
}

/** Set the signed axial spring force at the assembled length, preserving the current motion. */
export function setTrackIdlerPreload(w: World, idler: TrackIdler, preload: number): void {
  const { servo } = connections(w, idler);
  const target = freeLength(idler.initialLength, servo.stiffness, preload);
  setJointServo(w, idler.tensioner, target, servo.stiffness, servo.damping, servo.maxEffort);
}

/** Read the independent guide, wheel bearing and spring-damper loads. */
export function getTrackIdlerState(w: World, idler: TrackIdler): TrackIdlerState {
  const { guide, actuator, servo } = connections(w, idler);
  const { position: travel, speed } = getJointCoordinate(w, idler.guide);
  const { position: distance, speed: rate } = getJointCoordinate(w, idler.tensioner);
  const { force, torque } = getJointReaction(w, idler.guide);
  const pose = bodyPose(w, guide.bodyA);
  const axis = directionToWorld(pose, guide.localAxisA);
  const line = unit(
    sub(
      pointToWorld(bodyPose(w, idler.body), actuator.localAnchorB),
      pointToWorld(pose, actuator.localAnchorA)
    )
  );
  if (!line) throw new RangeError('idler tensioner eyes coincide');
  const ratio = dot(line, axis);
  const { stiffness, damping, target } = servo;
  const compression = target - distance;
  const axial = stiffness * compression - damping * rate;
  return {
    travel,
    speed,
    spinSpeed: getJointCoordinate(w, idler.wheel.axle).speed,
    force,
    torque,
    stopForce: guide.reaction?.idlerStopForce ?? 0,
    bearing: getJointReaction(w, idler.wheel.axle),
    tensioner: {
      length: distance,
      speed: rate,
      ratio,
      preload: (target - idler.initialLength) * stiffness,
      force: axial,
      alongGuide: ratio * axial,
      elasticEnergy: 0.5 * stiffness * compression ** 2,
      dampingPower: damping * rate ** 2,
      reaction: getJointReaction(w, idler.tensioner, 'motor').force,
    },
  };
}
