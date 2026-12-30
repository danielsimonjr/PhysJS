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

/** Input description of a scene joint. */
export interface MultibodySceneJointDescriptor extends Omit<
  MultibodyLoop,
  'type' | 'linkB' | 'length'
> {
  readonly type: MultibodyLoop['type'] | 'angular' | 'fixed' | 'revolute' | 'prismatic' | 'rope';
  readonly linkB: string;
  /** Positive target separation for a distance, maximum separation for a rope, in metres. */
  readonly length?: number;
  /** Zero displacement orientation of B in A axes, [w,x,y,z]. Captured by default. */
  readonly referenceRotation?: NumericInput;
  /** In A axes. Default +Z for revolute, +X for prismatic. */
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
  /** Couple on B, excluding the moment of the anchor impulse, in world axes. */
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
  if (!oriented && !radial && kind !== 'point') throw new TypeError('unknown scene joint type');
  if (!oriented && d.referenceRotation !== undefined)
    throw new TypeError('unexpected reference rotation');
  if (!hinge && !rail && (d.axis !== undefined || d.limits !== undefined))
    throw new TypeError('only revolute and prismatic scene joints have axes and limits');
  if (kind === 'angular' && (d.anchorA !== undefined || d.anchorB !== undefined))
    throw new TypeError('angular locks have no anchors');
  const axis =
    d.axis === undefined ? (hinge ? [0, 0, 1] : [1, 0, 0]) : unit(vector('axis', d.axis));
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
  const rule = {
    ...compileClosure({ ...d, type: radial ? 'distance' : 'point' }, i, j),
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
  geometry(rule, a, b);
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
function geometry(r: SceneRule, a: MultibodyFrame, b: MultibodyFrame) {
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
  if (r.reference) {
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
    ...(coordinate !== undefined && rate !== undefined ? { coordinate, rate } : {}),
  };
  return { state, delta, axis, angular, gradient };
}

/** Evaluate the current state of a scene constraint. */
export function sceneState(
  r: SceneRule,
  a: MultibodyFrame,
  b: MultibodyFrame
): MultibodySceneJointState {
  return {
    ...geometry(r, a, b).state,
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
  h: number
) {
  const rows: SceneRows = { bilateral: [], controls: [] };
  for (const r of rules) {
    const { state, delta, axis, angular, gradient } = geometry(r, frames[r.a]!, frames[r.b]!);
    const rail = r.kind === 'prismatic',
      hinge = r.kind === 'revolute';
    // Differentiating the rail's basis adds -omegaA x delta. Evaluating
    // both linear Jacobians at B gives that term and balances the moment.
    const ca = columns(model, frames, r.a, rail ? state.pointB : state.pointA);
    const cb = columns(model, frames, r.b, state.pointB);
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
    if (r.kind === 'distance') lock(gradient, state.error);
    else if (r.kind !== 'rope' && r.kind !== 'angular')
      for (const n of rail ? tangents(axis) : AXES) lock(n, dot(delta, n));
    if (r.reference) {
      for (const n of hinge ? tangents(axis) : AXES) lock(n, dot(angular, n), true);
    }

    const q = state.coordinate;
    if (q === undefined || (!r.drive && !r.limits && r.kind !== 'rope')) continue;
    const direction = jacobian(gradient, hinge);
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
          const result = hinge ? r.angularImpulse : r.impulse;
          for (let i = 0; i < 3; i++) result[i]! += amount * gradient[i]!;
          if (compliance) r.driveEffort = scalar('drive effort', amount / h, 'finite');
          else r.limitImpulse = scalar('stop impulse', r.limitImpulse + amount, 'finite');
        },
      });
    }
    // Predict crossing within h. Correct any existing overshoot gradually.
    const stop = (distance: number, sign: number) =>
      ((distance * sign > 0 ? r.stabilization : 1) * distance) / h;
    if (r.kind === 'rope') control(stop(r.length - q, -1), -Infinity, 0);
    if (r.limits) {
      const lo = r.limits[0]!,
        hi = r.limits[1]!;
      if (lo === hi) control((r.stabilization * (lo - q)) / h, -Infinity, Infinity);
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
