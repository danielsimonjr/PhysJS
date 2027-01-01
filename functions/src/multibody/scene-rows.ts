/** World-space geometry and reduced rows for connectors between trees. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { AXES, add, cross, dot, length, scale, sub, unit, type Vec } from '../collision/vector';
import { scalar, vector } from '../continuum/common';
import { tangents } from '../dynamics/solver';
import { transmissionGeometry, type ShaftMount } from '../joints/transmission';
import { readValue } from '../world/validate';
import { columns, type MultibodyFrame } from './dynamics';
import type { MultibodyLoopState } from './loops';
import {
  checkedRotation,
  compileClosure,
  driveParameters,
  type Multibody,
  type MultibodyClosure,
  type MultibodyDrive,
  type MultibodyLoop,
} from './model';
import { rotationVector, swingTwist } from './spherical';
import type { SceneRows } from './step';
import {
  cableGeometry,
  cableJacobian,
  cableState,
  recordCable,
  type Cable,
  type MultibodyCableGuide,
  type MultibodyCableState,
} from './scene-cable';

/** Input description of a scene joint. */
export interface MultibodySceneJointDescriptor extends Omit<
  MultibodyLoop,
  'type' | 'linkB' | 'length' | 'axis' | 'referenceRotation'
> {
  readonly type:
    | 'point'
    | 'distance'
    | 'angular'
    | 'fixed'
    | 'revolute'
    | 'prismatic'
    | 'rope'
    | 'gear'
    | 'pulley';
  readonly linkB: string;
  /** Target separation for a distance or maximum total path length for a rope, in metres. */
  readonly length?: number;
  /** Alias for a rope's length. An elastic rope can have zero rest length. */
  readonly maxLength?: number;
  /** Rope stiffness in N/m. Omit for a hard upper bound. */
  readonly stiffness?: number;
  /** Damping of positive extension, N s/m. Requires stiffness. */
  readonly damping?: number;
  /** Optional ordered frictionless points along a rope, from A to B. */
  readonly guides?: readonly MultibodyCableGuide[];
  /** Positive gear pitch-radius ratio A/B. */
  readonly ratio?: number;
  /** Positive pulley pitch radii, metres. */
  readonly radiusA?: number;
  readonly radiusB?: number;
  /** Zero displacement orientation of B in A axes, [w,x,y,z]. Captured by default. */
  readonly referenceRotation?: NumericInput;
  /** In A axes for revolute (+Z) and prismatic (+X). For a gear or
   * pulley the initial common shaft axis is in world coordinates (+Z). */
  readonly axis?: NumericInput;
  /** Revolute or prismatic travel [minimum,maximum] in radians or metres. */
  readonly limits?: NumericInput;
  readonly drive?: MultibodyDrive;
  /** Include collisions between these two links. Defaults to false. */
  readonly collideConnected?: boolean;
}

type Kind = MultibodySceneJointDescriptor['type'];

/** Compiled closure rule for a scene constraint. */
export interface SceneRule extends MultibodyClosure {
  kind: Kind;
  cable?: Cable;
  spring: { stiffness: number; damping: number } | undefined;
  shaft: ShaftMount | undefined;
  /** Lever from B's shaft centre to its current pitch contact, for readback. */
  pitchArm?: number[];
  axis: number[];
  reference: number[] | undefined;
  limits: number[] | undefined;
  drive: MultibodyDrive | undefined;
  angularImpulse: Float64Array;
  torque: Float64Array;
  driveEffort: number;
  limitImpulse: number;
}

/** Measured state of a scene joint. */
export interface MultibodySceneJointState extends MultibodyLoopState {
  /** Magnitudes of the constrained rotation and relative angular velocity, rad and rad/s. */
  readonly angularError: number;
  readonly angularSpeed: number;
  /** Free couple on B in world axes. Includes the pitch force's moment
   * about shaft B for gears and pulleys. */
  readonly angularImpulse: number[];
  readonly torque: number[];
  /** Signed hinge angle, rail displacement or rope separation, and its derivative. */
  readonly coordinate?: number;
  readonly rate?: number;
  /** Signed excursion outside the interval. Positive for upper violations. */
  readonly limitError: number;
  /** Stop impulse on B. Negative for upper stops and rope tension. */
  readonly limitImpulse: number;
  /** Mean motor force or torque on B over the last step. */
  readonly driveEffort: number;
  /** Present for a rope routed through one or more points. */
  readonly cable?: MultibodyCableState;
  /** World pitch geometry and speeds in m/s. Absent for a disengaged transmission. */
  readonly transmission?: {
    readonly pointA: number[];
    readonly pointB: number[];
    readonly direction: number[];
    readonly speedA: number;
    readonly speedB: number;
    readonly slip: number;
  };
}

/** Resolve the drive for the selected joint kind. */
export function sceneDrive(kind: Kind, drive?: MultibodyDrive) {
  if (kind !== 'revolute' && kind !== 'prismatic')
    throw new TypeError('only revolute and prismatic scene joints accept a drive');
  if (drive === undefined) return;
  const result = driveParameters(drive);
  if (kind === 'revolute' && Math.abs(result.target) > Math.PI)
    throw new RangeError('expected a principal hinge angle');
  return result;
}

const relativeRotation = (a: MultibodyFrame, b: MultibodyFrame) =>
  quaternionMultiply(quaternionConjugate(a.rotation), b.rotation);

/** Compile a scene joint into a closure rule. */
export function compileRule(
  d: MultibodySceneJointDescriptor,
  i: number,
  j: number,
  a: MultibodyFrame,
  b: MultibodyFrame
): SceneRule {
  const kind = d.type;
  const rail = kind === 'prismatic',
    hinge = kind === 'revolute';
  const oriented = rail || hinge || kind === 'angular' || kind === 'fixed';
  const radial = kind === 'distance' || kind === 'rope';
  const shaft = kind === 'gear' || kind === 'pulley';
  if (!oriented && !radial && !shaft && kind !== 'point')
    throw new TypeError('unknown scene joint type');
  if (
    kind !== 'rope' &&
    (d.stiffness !== undefined || d.damping !== undefined || d.maxLength !== undefined)
  )
    throw new TypeError('only ropes accept stiffness, damping and maxLength');
  if (kind !== 'rope' && d.guides !== undefined) throw new TypeError('only ropes accept guides');
  if (d.maxLength !== undefined && d.length !== undefined)
    throw new TypeError('specify a single rope length');
  if (d.stiffness === undefined && d.damping !== undefined)
    throw new TypeError('rope damping requires positive stiffness');
  if (kind !== 'gear' && d.ratio !== undefined) throw new TypeError('only gears accept ratio');
  if (kind !== 'pulley' && (d.radiusA !== undefined || d.radiusB !== undefined))
    throw new TypeError('only pulleys accept pitch radii');
  if (shaft && d.stabilization !== undefined)
    throw new TypeError('velocity transmissions have no position stabilization');
  if (!oriented && d.referenceRotation !== undefined)
    throw new TypeError('unexpected reference rotation');
  if (!hinge && !rail && (d.limits !== undefined || (!shaft && d.axis !== undefined)))
    throw new TypeError('unexpected scene joint axis or limits');
  if (kind === 'angular' && (d.anchorA !== undefined || d.anchorB !== undefined))
    throw new TypeError('angular locks have no anchors');
  const axis =
    d.axis === undefined ? (hinge || shaft ? [0, 0, 1] : [1, 0, 0]) : unit(vector('axis', d.axis));
  if (!axis?.every(Number.isFinite) || !axis.some((x) => x !== 0))
    throw new RangeError('invalid scene joint axis');
  const limits =
    d.limits === undefined
      ? undefined
      : readValue('limits', d.limits, { components: 2, rule: 'finite' });
  if (limits && (limits[0]! > limits[1]! || (hinge && limits.some((x) => Math.abs(x) >= Math.PI))))
    throw new RangeError('expected ordered travel limits and hinge stops inside (-pi, pi)');
  const reference = oriented
    ? checkedRotation(d.referenceRotation ?? relativeRotation(a, b))
    : undefined;
  const closure = compileClosure(
    {
      id: d.id,
      type: radial ? 'distance' : 'point',
      linkA: d.linkA,
      linkB: d.linkB,
      ...(d.anchorA !== undefined && { anchorA: d.anchorA }),
      ...(d.anchorB !== undefined && { anchorB: d.anchorB }),
      ...((d.maxLength ?? d.length) !== undefined && { length: d.maxLength ?? d.length }),
      ...(d.stabilization !== undefined && { stabilization: d.stabilization }),
    },
    i,
    j,
    kind === 'rope' && d.stiffness !== undefined
  );
  const rule: SceneRule = {
    ...closure,
    spring:
      d.stiffness === undefined
        ? undefined
        : {
            stiffness: scalar('stiffness', d.stiffness),
            damping: d.damping === undefined ? 0 : scalar('damping', d.damping, 'nonNegative'),
          },
    shaft: shaft
      ? {
          transmission:
            kind === 'gear'
              ? { kind, ratio: scalar('ratio', d.ratio) }
              : {
                  kind: 'pulley',
                  radiusA: scalar('radiusA', d.radiusA),
                  radiusB: scalar('radiusB', d.radiusB),
                },
          localAxisA: rotate(quaternionConjugate(a.rotation), axis),
          localAxisB: rotate(quaternionConjugate(b.rotation), axis),
          localAnchorA: closure.anchorA,
          localAnchorB: closure.anchorB,
        }
      : undefined,
    kind,
    axis,
    reference,
    limits,
    drive: d.drive === undefined ? undefined : sceneDrive(kind, d.drive),
    angularImpulse: new Float64Array(3),
    torque: new Float64Array(3),
    driveEffort: 0,
    limitImpulse: 0,
  };
  const initial = geometry(rule, a, b);
  if (shaft && !initial.state.transmission)
    throw new RangeError('invalid initial transmission geometry');
  return rule;
}

function anchor(f: MultibodyFrame, offset: number[]) {
  const arm = rotate(f.rotation, offset);
  return {
    point: add(f.position, arm),
    velocity: add(f.linearVelocity, cross(f.angularVelocity, arm)),
  };
}

const zero = [0, 0, 0];
function geometry(r: SceneRule, a: MultibodyFrame, b: MultibodyFrame, frames?: MultibodyFrame[]) {
  const left = anchor(a, r.anchorA),
    right = anchor(b, r.anchorB);
  const delta = sub(right.point, left.point);
  const rail = r.kind === 'prismatic',
    hinge = r.kind === 'revolute';
  const relative = sub(right.velocity, left.velocity);
  // For a moving rail the derivative is measured in A's rotating frame.
  const velocity = rail ? sub(relative, cross(a.angularVelocity, delta)) : relative;
  const omega = sub(b.angularVelocity, a.angularVelocity);
  const axis = rotate(a.rotation, r.axis);
  const perpendicular = (v: number[]) => sub(v, scale(axis, dot(v, axis)));
  let angular = zero,
    gradient = axis,
    coordinate: number | undefined,
    rate: number | undefined;
  let error = length(delta),
    speed = length(velocity),
    limitError = 0;
  let transmission: MultibodySceneJointState['transmission'];
  const path = r.cable ? cableGeometry(r.cable, frames) : undefined;
  if (path) {
    coordinate = path.distance;
    speed = rate = path.rate;
    error = limitError = Math.max(0, coordinate - r.length);
    gradient = path.points[path.points.length - 1]!.gradient;
  } else if (r.shaft) {
    error = speed = 0;
    const contact = transmissionGeometry(r.shaft, a, b);
    if (contact) {
      const { pointA, pointB, direction } = contact;
      const surface = (f: MultibodyFrame, p: number[]) =>
        dot(direction, add(f.linearVelocity, cross(f.angularVelocity, sub(p, f.position))));
      const speedA = surface(a, pointA),
        speedB = surface(b, pointB);
      speed = speedB - speedA;
      transmission = { pointA, pointB, direction, speedA, speedB, slip: speed };
    }
  } else if (r.reference) {
    const q = quaternionMultiply(relativeRotation(a, b), quaternionConjugate(r.reference));
    if (hinge) {
      const twist = swingTwist(q, r.axis);
      angular = twist.direction ? rotate(a.rotation, scale(twist.direction, twist.swing)) : zero;
      gradient = rotate(a.rotation, twist.gradient);
      coordinate = twist.angle;
      rate = dot(gradient, omega);
    } else angular = rotate(a.rotation, rotationVector(q));
    if (rail) {
      coordinate = dot(axis, delta);
      rate = dot(axis, velocity);
      error = length(perpendicular(delta));
      speed = length(perpendicular(velocity));
    } else if (r.kind === 'angular') error = speed = 0;
    if (r.limits && coordinate !== undefined)
      limitError = coordinate - Math.max(r.limits[0]!, Math.min(r.limits[1]!, coordinate));
  } else if (r.type === 'distance') {
    if (error === 0 && r.kind === 'distance')
      throw new RangeError('coincident distance anchors on loop ' + r.id);
    gradient = unit(delta) ?? unit(velocity) ?? axis;
    speed = dot(velocity, gradient);
    if (r.kind === 'rope') {
      coordinate = error;
      rate = speed;
      limitError = Math.max(0, error - r.length);
      error = limitError;
    } else error -= r.length;
  }
  const angularSpeed = r.reference ? length(hinge ? perpendicular(omega) : omega) : 0;
  const angularError = length(angular);
  if (
    ![
      ...left.point,
      ...right.point,
      ...gradient,
      error,
      speed,
      angularSpeed,
      angularError,
      coordinate ?? 0,
      rate ?? 0,
      limitError,
    ].every(Number.isFinite)
  )
    throw new RangeError('nonfinite scene joint geometry');
  const state = {
    pointA: left.point,
    pointB: right.point,
    error,
    speed,
    angularSpeed,
    angularError,
    limitError,
    ...(transmission && { transmission }),
    ...(coordinate !== undefined && rate !== undefined ? { coordinate, rate } : {}),
  };
  return { state, delta, axis, angular, gradient, path };
}

/** Evaluate the current state of a scene constraint. */
export function sceneState(
  r: SceneRule,
  a: MultibodyFrame,
  b: MultibodyFrame
): MultibodySceneJointState {
  const { state, path } = geometry(r, a, b);
  return {
    ...state,
    ...(r.cable && path && { cable: cableState(r.cable, path, r.length) }),
    impulse: Array.from(r.impulse),
    force: Array.from(r.force),
    angularImpulse: Array.from(r.angularImpulse),
    torque: Array.from(r.torque),
    driveEffort: r.driveEffort,
    limitImpulse: r.limitImpulse,
  };
}

/** Assemble the constraint rows for the scene solve. */
export function sceneRows(
  model: Multibody,
  frames: MultibodyFrame[],
  rules: SceneRule[],
  h: number,
  deferCorrection = false
) {
  const rows: SceneRows = { bilateral: [], controls: [] };
  for (const r of rules) {
    const { state, delta, axis, angular, gradient, path } = geometry(
      r,
      frames[r.a]!,
      frames[r.b]!,
      frames
    );
    const rail = r.kind === 'prismatic',
      hinge = r.kind === 'revolute';
    // Differentiating the rail's basis adds -omegaA x delta. Evaluating
    // both linear Jacobians at B gives that term and balances the moment.
    const pitch = state.transmission;
    if (r.shaft && !pitch) continue;
    const ca = path
      ? []
      : columns(model, frames, r.a, pitch?.pointA ?? (rail ? state.pointB : state.pointA));
    const cb = path ? [] : columns(model, frames, r.b, pitch?.pointB ?? state.pointB);
    function jacobian(direction: Vec, torque: boolean) {
      const jac = new Array<number>(model.velocity.length).fill(0);
      for (const c of ca) jac[c.dof]! -= dot(direction, torque ? c.angular : c.linear);
      for (const c of cb) jac[c.dof]! += dot(direction, torque ? c.angular : c.linear);
      if (!jac.every(Number.isFinite)) throw new RangeError('nonfinite scene joint gradient');
      return jac;
    }
    function lock(direction: Vec, error: number, torque = false) {
      rows.bilateral.push({
        loop: { stabilization: r.stabilization, impulse: torque ? r.angularImpulse : r.impulse },
        direction,
        jac: jacobian(direction, torque),
        error,
        bias: 0,
      });
    }
    if (pitch) {
      // One bilateral line-speed row, including centre translation and
      // the pitch arms. There is no gear tooth or belt phase error.
      r.pitchArm = sub(pitch.pointB, state.pointB);
      lock(pitch.direction, 0);
      continue;
    }
    if (r.kind === 'distance') lock(gradient, state.error);
    else if (r.kind !== 'rope' && r.kind !== 'angular')
      for (const n of rail ? tangents(axis) : AXES) lock(n, dot(delta, n));
    if (r.reference) {
      for (const n of hinge ? tangents(axis) : AXES) lock(n, dot(angular, n), true);
    }

    const stabilization = deferCorrection ? 0 : r.stabilization;
    const q = state.coordinate;
    if (q === undefined || (!r.drive && !r.limits && r.kind !== 'rope')) continue;
    const direction = path ? cableJacobian(model, frames, path) : jacobian(gradient, hinge);
    function control(target: number, lower: number, upper: number, compliance = 0) {
      if (![target, compliance].every(Number.isFinite))
        throw new RangeError('invalid scene joint constraint');
      rows.controls.push({
        direction,
        target,
        lower,
        upper,
        compliance,
        record(amount) {
          if (r.cable && path) recordCable(r.cable, path, amount, h);
          const result = hinge ? r.angularImpulse : r.impulse;
          for (let i = 0; i < 3; i++) result[i]! += amount * gradient[i]!;
          if (compliance && r.kind !== 'rope')
            r.driveEffort = scalar('drive effort', amount / h, 'finite');
          else r.limitImpulse = scalar('stop impulse', r.limitImpulse + amount, 'finite');
        },
      });
    }
    // Predict crossing within h. Correct any existing overshoot gradually.
    const stop = (distance: number, sign: number) =>
      ((distance * sign > 0 ? stabilization : 1) * distance) / h;
    if (r.kind === 'rope') {
      const gap = r.length - q;
      if (r.spring) {
        // Backward Euler on positive extension. While slack, only the
        // part of the step extending beyond the free length loads the damper.
        const { stiffness, damping } = r.spring;
        const gain = damping + h * stiffness;
        const compliance = scalar('rope compliance', 1 / (h * gain));
        control(gap > 0 ? gap / h : (stiffness / gain) * gap, -Infinity, 0, compliance);
      } else control(stop(gap, -1), -Infinity, 0);
    }
    if (r.limits) {
      const lo = r.limits[0]!,
        hi = r.limits[1]!;
      if (lo === hi) control((stabilization * (lo - q)) / h, -Infinity, Infinity);
      else {
        control(stop(lo - q, 1), 0, Infinity);
        control(stop(hi - q, -1), -Infinity, 0);
      }
    }
    const drive = r.drive;
    if (drive && drive.maxEffort > 0) {
      const gain = drive.damping + h * drive.stiffness;
      const bound = h * drive.maxEffort;
      const difference = drive.target - q;
      const error =
        hinge && !r.limits ? Math.atan2(Math.sin(difference), Math.cos(difference)) : difference;
      const target = (drive.stiffness * error + drive.damping * (drive.speed ?? 0)) / gain;
      control(target, -bound, bound, 1 / (h * gain));
    }
  }
  return rows;
}
