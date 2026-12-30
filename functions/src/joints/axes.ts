/** Validation and frame kinematics shared by generic and spherical joint controls. */
import { quaternionFromAxisAngle, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import {
  JointAxesMask,
  type JointAxis,
  type JointAxisControls,
  type JointAxisMotor,
  type JointRecord,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { add, AXES, cross, dot, length, scale, sub, unit, type Vec } from '../collision/vector';
import { readWorldVector } from '../world/planar';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';
import { rotate, rotationError, twist, unwrap } from './coordinates';

export const linearAxes = ['LinX', 'LinY', 'LinZ'] as const;
export const angularAxes = ['AngX', 'AngY', 'AngZ'] as const;
const names = new Set(Object.keys(JointAxesMask));
const controlKeys = new Set(['limits', 'motor']);
const motorKeys = new Set(['target', 'speed', 'stiffness', 'damping', 'model', 'maxEffort']);
const planar = JointAxesMask.LinX | JointAxesMask.LinY | JointAxesMask.AngZ;

/** Validate a joint axis mask for the world dimension. */
export function checkedMask(world: World, value: number) {
  const mask = world.dims === 2 ? planar : 63;
  if (!Number.isInteger(value) || value < 0 || value > mask || (value & mask) !== value)
    throw new RangeError('invalid lockedAxes mask for ' + world.dims + 'D');
  return value;
}

/** Check that the joint supports the selected axis. */
export function checkAxis(world: World, type: string, axis: JointAxis) {
  if (type !== 'generic' && type !== 'spherical')
    throw new RangeError('expected a generic or spherical joint');
  if (!names.has(axis) || (world.dims === 2 && !(JointAxesMask[axis] & planar)))
    throw new RangeError('invalid joint axis for ' + world.dims + 'D');
  if (type === 'spherical' && JointAxesMask[axis] < JointAxesMask.AngX)
    throw new RangeError('spherical controls require angular axes');
}

function checkedMotor(m: JointAxisMotor, angular: boolean): JointAxisMotor {
  requireRecord('axis motor', m);
  rejectUnknownKeys('axis motor', m, motorKeys);
  const { target, speed, stiffness, damping, model, maxEffort } = m;
  const check = (label: string, x: number, rule: 'positive' | 'nonNegative' | 'finite') =>
    readValue(label, x, { components: 1, scalar: true, rule });
  check('maxEffort', maxEffort, 'nonNegative');
  if (model !== undefined && model !== 'force' && model !== 'acceleration')
    throw new RangeError('axis motor model must be force or acceleration');
  if (speed === undefined && target === undefined)
    throw new TypeError('axis motor needs speed or target');
  if ((target === undefined) !== (stiffness === undefined))
    throw new TypeError('target and stiffness are both required');
  if (speed !== undefined) check('speed', speed, 'finite');
  if (target !== undefined) {
    check('target', target, 'finite');
    if (angular && Math.abs(target) >= Math.PI)
      throw new RangeError('angular target must lie between -pi and pi');
  }
  if (stiffness !== undefined) check('stiffness', stiffness, 'positive');
  if (damping !== undefined)
    check('damping', damping, target === undefined ? 'positive' : 'nonNegative');
  return {
    maxEffort,
    ...(speed === undefined ? {} : { speed }),
    ...(target === undefined ? {} : { target, stiffness: stiffness! }),
    ...(damping === undefined ? {} : { damping }),
    ...(model === undefined ? {} : { model }),
  };
}

/** Build fresh controls in fixed axis order for snapshots and deterministic row order. */
export function checkedControls(
  world: World,
  type: string,
  lock: number,
  input: JointAxisControls,
  continuousAxis?: JointRecord['continuousAxis']
) {
  requireRecord('axisControls', input);
  rejectUnknownKeys('axisControls', input, names);
  const out: Partial<Record<JointAxis, { limits?: number[]; motor?: JointAxisMotor }>> = {};
  for (const axis of [...linearAxes, ...angularAxes]) {
    if (!Object.hasOwn(input, axis)) continue;
    checkAxis(world, type, axis);
    const bit = JointAxesMask[axis];
    if (lock & bit) throw new RangeError('locked axis cannot have controls: ' + axis);
    const control = input[axis];
    if (!control) throw new TypeError('missing control for ' + axis);
    requireRecord('control for ' + axis, input[axis]);
    rejectUnknownKeys('control for ' + axis, control, controlKeys);
    const { limits, motor } = control;
    if (motor === undefined && limits === undefined)
      throw new TypeError('axis control needs limits or motor');
    const boundedAngle = bit >= JointAxesMask.AngX && axis !== continuousAxis;
    const c: { limits?: number[]; motor?: JointAxisMotor } = {};
    if (limits !== undefined) {
      const values = readValue('limits', limits, { components: 2, rule: 'finite' });
      if (values[0]! > values[1]!)
        throw new RangeError('lower joint limit must not exceed upper limit');
      if (boundedAngle && (values[0]! <= -Math.PI || values[1]! >= Math.PI))
        throw new RangeError('angular limits must be strictly between -pi and pi');
      c.limits = values;
    }
    if (motor !== undefined) c.motor = checkedMotor(motor, boundedAngle);
    out[axis] = c;
  }
  return Object.keys(out).length ? { axisControls: out } : {};
}

/** The shortest rotation from +X to x fixes the frame roll unless Y is given. */
export function secondary(world: World, x: number[], input?: NumericInput) {
  if (input !== undefined) {
    if (world.dims === 2) throw new RangeError('secondaryAxis requires a 3D generic joint');
    const y = unit(readWorldVector(world, 'secondaryAxis', input));
    if (!y || Math.abs(dot(x, y)) > 1e-9)
      throw new RangeError('secondaryAxis must be nonzero and perpendicular to axis');
    return cross(unit(cross(x, y))!, x);
  }
  if (world.dims === 2) return [-x[1]!, x[0]!, 0];
  const normal = cross(AXES[0]!, x);
  const axis = unit(normal);
  if (!axis) return [0, 1, 0]; // Antiparallel X uses a half-turn around Y.
  return rotate(quaternionFromAxisAngle(axis, Math.atan2(length(normal), x[0]!)), AXES[1]!);
}

interface Frame {
  readonly rotation: Vec;
  readonly position: Vec;
}

function worldAxis(joint: JointRecord, a: Frame, axis: JointAxis) {
  const bit = JointAxesMask[axis];
  const angular = bit >= JointAxesMask.AngX;
  const k = Math.log2(bit) - (angular ? 3 : 0);
  const local =
    joint.type === 'spherical'
      ? AXES[k]!
      : k === 0
        ? joint.localAxisA
        : k === 1
          ? joint.localSecondaryA!
          : cross(joint.localAxisA, joint.localSecondaryA!);
  return rotate(a.rotation, local);
}

/** Position gradient in world coordinates. Both linear moment arms reach
 * B's anchor because the basis in which the displacement is measured turns with A. */
export function axisGeometry(joint: JointRecord, a: Frame, b: Frame, axis: JointAxis) {
  const angular = JointAxesMask[axis] >= JointAxesMask.AngX;
  const d = worldAxis(joint, a, axis);
  if (!angular) {
    const pa = add(a.position, rotate(a.rotation, joint.localAnchorA));
    const pb = add(b.position, rotate(b.rotation, joint.localAnchorB));
    return { position: dot(sub(pb, pa), d), direction: d, point: pb };
  }
  const q = rotationError(joint, a, b);
  if (!joint.continuousAxis) return logComponent(q, d);
  // Write the relative rotation as S * T, with T about the selected
  // axis n and S the shortest swing from n to e. The twist gradient
  // (n + e) / (1 + n.e) becomes singular when e is opposite n.
  const selected = joint.continuousAxis === axis;
  const n = selected ? d : worldAxis(joint, a, joint.continuousAxis);
  const e = rotate(q, n);
  const denominator = 1 + dot(n, e);
  const singular = denominator <= 1e-10;
  const angle = singular ? joint.unwrappedAngle! : twist(q, n);
  const gradient = singular ? [0, 0, 0] : scale(add(n, e), 1 / denominator);
  if (selected)
    return {
      position: singular ? angle : unwrap(angle, joint.unwrappedAngle),
      direction: gradient,
    };
  // In A's rotating frame, swing velocity is relative spin minus
  // e * twistRate. Freeze T at the pole to keep swing rows available.
  const swing = quaternionMultiply(q, quaternionFromAxisAngle(n, -angle));
  const { position, direction } = logComponent(swing, d);
  return { position, direction: sub(direction, scale(gradient, dot(direction, e))) };
}

/** J_l(log(R))^-T maps a log component's gradient to a world torque direction. */
function logComponent(q: number[], d: number[]) {
  const v = q.slice(1),
    sine = length(v);
  const angle = 2 * Math.atan2(sine, Math.abs(q[0]!));
  // At an exact half-turn pick the same branch for q and -q.
  const negative = q[0]! < 0 || (q[0] === 0 && (v.find((x) => x !== 0) ?? 0) < 0);
  const r = scale(v, (negative ? -1 : 1) * (sine > 0 ? angle / sine : 2));
  const factor =
    angle < 1e-3
      ? 1 / 12 + (angle * angle) / 720
      : (1 - (angle * Math.abs(q[0]!)) / (2 * sine)) / (angle * angle);
  const t = cross(r, d);
  const direction = add(d, add(scale(t, 0.5), scale(cross(r, t), factor)));
  return { position: dot(r, d), direction };
}
