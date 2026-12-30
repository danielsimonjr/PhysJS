/** Pose feedback expressed in world coordinates. The caller controls the sample interval. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionNormalize,
} from '@danielsimonjr/mathts-functions';
import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { bodyPose } from './collision/pose';
import { rotationVector } from './multibody/spherical';
import {
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  getPosition,
  setAngularVelocity,
  setLinearVelocity,
} from './world/bodies';
import { getAxisLocks } from './world/mobility';
import { readWorldRotation } from './world/planar';
import { readValue, rejectUnknownKeys, requireRecord } from './world/validate';

/** Axes available to the PID controller. */
export type PidAxis = 'x' | 'y' | 'z' | 'angX' | 'angY' | 'angZ';
/** Proportional, integral and derivative gains. */
export interface PidGains {
  readonly kp: number;
  readonly ki: number;
  readonly kd: number;
  /** Symmetric cap on the integrated pose error. Omit for no cap. */
  readonly integralLimit?: number;
  /** Symmetric per-sample change in velocity. Omit for no cap. */
  readonly maxCorrection?: number;
}
/** Configuration of the PID controller. */
export interface PidOptions extends PidGains {
  /** In 3D, follow the target quaternion sign up to one full revolution. Default shortest. */
  readonly rotationPath?: 'shortest' | 'quaternion';
  /** Enabled axes. Defaults to all axes in this dimension. */
  readonly axes?: readonly PidAxis[];
}
/** Desired state for feedback control. */
export interface PidTarget {
  readonly position?: NumericInput;
  readonly linearVelocity?: NumericInput;
  readonly rotation?: NumericInput;
  readonly angularVelocity?: NumericInput;
}
/** Controller state including accumulated errors. */
export interface PidController {
  readonly body: BodyHandle;
  readonly rotationPath: 'shortest' | 'quaternion';
  readonly dims: 2 | 3;
  axes: readonly PidAxis[];
  readonly gains: PidGains[];
  readonly integral: number[];
}

const planar: readonly PidAxis[] = ['x', 'y', 'angZ'];
const space: readonly PidAxis[] = ['x', 'y', 'z', 'angX', 'angY', 'angZ'];
const gainKeys = new Set(['kp', 'ki', 'kd', 'integralLimit', 'maxCorrection']);
const targetKeys = new Set(['position', 'linearVelocity', 'rotation', 'angularVelocity']);

function axes(dims: 2 | 3, selected?: readonly PidAxis[]) {
  const all = dims === 2 ? planar : space;
  if (selected === undefined) return [...all];
  if (
    !Array.isArray(selected) ||
    new Set(selected).size !== selected.length ||
    Array.from(selected).some((x) => !all.includes(x))
  )
    throw new RangeError('expected distinct PID axes in this dimension');
  return [...selected];
}

function checked(settings: PidGains) {
  requireRecord('PID gains', settings);
  rejectUnknownKeys('PID gains', settings, gainKeys);
  for (const key of gainKeys) {
    const x = settings[key];
    if (x === undefined && (key === 'integralLimit' || key === 'maxCorrection')) continue;
    if (typeof x !== 'number' || !Number.isFinite(x) || x < 0)
      throw new RangeError('invalid PID ' + key);
  }
  return { ...settings };
}

function bodyCheck(world: World, body: BodyHandle) {
  if (getBodyType(world, body) !== 'dynamic') throw new RangeError('PID requires a dynamic body');
}

/** One controller per body. Its plain data can be checkpointed alongside the world. */
export function createPidController(
  world: World,
  body: BodyHandle,
  options: PidOptions
): PidController {
  bodyCheck(world, body);
  requireRecord('PID options', options);
  const { axes: enabled, rotationPath = 'shortest', ...settings } = options;
  if (rotationPath !== 'shortest' && (rotationPath !== 'quaternion' || world.dims !== 3))
    throw new RangeError('invalid PID rotation path');
  const gains = checked(settings);
  const all = axes(world.dims);
  return {
    body,
    dims: world.dims,
    rotationPath,
    axes: axes(world.dims, enabled),
    gains: all.map(() => ({ ...gains })),
    integral: all.map(() => 0),
  };
}

/** Select the axes that the controller drives. */
export function setPidAxes(controller: PidController, enabled: readonly PidAxis[]) {
  controller.axes = axes(controller.dims, enabled);
}

/** Replace gains and caps on the selected axes, preserving the integral. */
export function setPidGains(
  controller: PidController,
  settings: PidGains,
  selected?: readonly PidAxis[]
) {
  const gains = checked(settings);
  const all = axes(controller.dims);
  for (const name of axes(controller.dims, selected))
    controller.gains[all.indexOf(name)] = { ...gains };
}

/** Clear accumulated integral errors. */
export function resetPidIntegrals(controller: PidController, selected?: readonly PidAxis[]) {
  const all = axes(controller.dims);
  for (const name of axes(controller.dims, selected)) controller.integral[all.indexOf(name)] = 0;
}

function clamp(x: number, limit = Infinity) {
  if (!Number.isFinite(x)) throw new RangeError('PID calculation overflow');
  return Math.max(-limit, Math.min(x, limit));
}

function calculate(world: World, c: PidController, target: PidTarget, dt: number, apply: boolean) {
  if (!Number.isFinite(dt) || dt <= 0 || world.dims !== c.dims)
    throw new RangeError('invalid PID interval or dimension');
  const { body, dims } = c;
  bodyCheck(world, body);
  requireRecord('PID target', target);
  rejectUnknownKeys('PID target', target, targetKeys);
  const velocity = getLinearVelocity(world, body),
    spin = getAngularVelocity(world, body);
  const locks = getAxisLocks(world, body);
  const all = axes(dims);
  const integral = c.integral.slice();
  const lin = target.position !== undefined || target.linearVelocity !== undefined;
  const ang = target.rotation !== undefined || target.angularVelocity !== undefined;
  if (!lin && !ang) throw new RangeError('missing PID target');
  function read(key: keyof PidTarget, n: number) {
    return target[key] === undefined
      ? Array<number>(n).fill(0)
      : readValue(key, target[key], { rule: 'finite', components: n });
  }
  const position = getPosition(world, body);
  const goal = target.position === undefined ? position : read('position', dims);
  const linearSpeed = read('linearVelocity', dims),
    angularSpeed = read('angularVelocity', spin.length);
  let turn = spin.map(() => 0);
  if (target.rotation !== undefined) {
    const q = readWorldRotation(world, 'rotation', read('rotation', dims === 2 ? 1 : 4));
    if (!(Math.hypot(...q) > 0)) throw new RangeError('expected a nonzero PID rotation');
    const delta = quaternionMultiply(
      quaternionNormalize(q),
      quaternionConjugate(bodyPose(world, body).rotation)
    );
    if (c.rotationPath === 'quaternion') {
      const vector = delta.slice(1),
        n = Math.hypot(...vector);
      if (n > 0) turn = vector.map((x) => (x / n) * 2 * Math.atan2(n, delta[0]!));
    } else {
      const r = rotationVector(delta);
      turn = dims === 2 ? [r[2]!] : r;
    }
  }
  function update(i: number, error: number, rate: number, locked: boolean) {
    const g = c.gains[i]!;
    if (locked) return 0;
    integral[i] = clamp(integral[i]! + dt * error, g.integralLimit);
    if (!c.axes.includes(all[i]!)) return 0;
    return clamp(g.kp * error + g.ki * integral[i]! + g.kd * rate, g.maxCorrection);
  }
  const linear = velocity.map((v, i) =>
    lin ? update(i, goal[i]! - position[i]!, linearSpeed[i]! - v, locks.translation[i]!) : 0
  );
  const angular = spin.map((v, i) =>
    ang
      ? update(
          dims + i,
          turn[i]!,
          angularSpeed[i]! - v,
          typeof locks.rotation === 'boolean' ? locks.rotation : locks.rotation[i]!
        )
      : 0
  );
  if (apply) {
    const v = velocity.map((x, i) => clamp(x + linear[i]!));
    const w = spin.map((x, i) => clamp(x + angular[i]!));
    if (linear.some(Boolean)) setLinearVelocity(world, body, v);
    if (angular.some(Boolean)) setAngularVelocity(world, body, w);
  }
  c.integral.splice(0, c.integral.length, ...integral);
  return { linear, angular };
}

/** Sample once and accumulate error without changing the body. */
export function pidCorrection(
  world: World,
  controller: PidController,
  target: PidTarget,
  dt: number
) {
  return calculate(world, controller, target, dt, false);
}

/** Sample once, accumulate error and add the correction to the current velocities. */
export function applyPidCorrection(
  world: World,
  controller: PidController,
  target: PidTarget,
  dt: number
) {
  return calculate(world, controller, target, dt, true);
}
