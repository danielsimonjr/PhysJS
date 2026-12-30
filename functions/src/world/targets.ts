import { solverPose, targetOrigin } from './mass-frame';
import { requireRecord, rejectUnknownKeys } from './validate';
import {
  quaternionConjugate,
  quaternionLog,
  quaternionExp,
  quaternionSlerp,
  quaternionMultiply,
  quaternionNormalize,
} from '@danielsimonjr/mathts-functions';
import {
  BODY_TYPES,
  type BodyHandle,
  type World,
  type NumericInput,
} from '@danielsimonjr/physjs-core';
import { bodyPose } from '../collision/pose';
import { add, cross, length, scale, sub, neg } from '../collision/vector';
import { getBodyType } from './bodies';
import { requireSlot } from './handles';
import { readWorldVector, readWorldRotation } from './planar';

const prescribed = BODY_TYPES.findIndex((t) => t.name === 'kinematic-position');
const moving = BODY_TYPES.findIndex((t) => t.name === 'kinematic-velocity');

/** Move a position-driven kinematic body during the next step, transferring contact momentum. */
export function setKinematicTarget(
  world: World,
  body: BodyHandle,
  position: NumericInput,
  rotation?: NumericInput
): void {
  if (getBodyType(world, body) !== 'kinematic-position')
    throw new RangeError('expected kinematic-position body');
  const target = {
    position: readWorldVector(world, 'position', position),
    rotation:
      rotation === undefined
        ? [...bodyPose(world, body).rotation]
        : quaternionNormalize(readWorldRotation(world, 'rotation', rotation)),
  };
  (world.targets ??= new Map()).set(body, target);
}

export interface KinematicOriginTarget {
  /** Absolute position of the authored origin. Retains the pending position if omitted. */
  readonly position?: NumericInput;
  /** Absolute orientation of the authored axes. Retains the pending orientation if omitted. */
  readonly rotation?: NumericInput;
  /** Maximum rotation used for contact velocities in one frame, radians. Defaults to π/4. */
  readonly angularStepLimit?: number;
}

/** Pending pose of the authored frame, or its current pose before a command. */
export function getNextBodyOriginPose(world: World, body: BodyHandle) {
  if (getBodyType(world, body) !== 'kinematic-position')
    throw new RangeError('expected kinematic-position body');
  return targetOrigin(world, body);
}

const targetKeys = new Set(['position', 'rotation', 'angularStepLimit']);

/** Change either or both components of a prescribed pose in authored coordinates. */
export function setKinematicOriginTarget(
  world: World,
  body: BodyHandle,
  edit: KinematicOriginTarget
) {
  const before = getNextBodyOriginPose(world, body);
  requireRecord('kinematic target', edit);
  rejectUnknownKeys('kinematic target', edit, targetKeys);
  const {
    position = before.position,
    rotation = before.rotation,
    angularStepLimit = world.targets?.get(body)?.angularStepLimit ?? Math.PI / 4,
  } = edit as KinematicOriginTarget;
  if (edit.position === undefined && edit.rotation === undefined)
    throw new TypeError('expected a target position or rotation');
  if (!Number.isFinite(angularStepLimit) || angularStepLimit <= 0 || angularStepLimit > Math.PI)
    throw new RangeError('expected angularStepLimit in (0, pi]');
  const target = { ...solverPose(world, body, position, rotation), angularStepLimit };
  (world.targets ??= new Map()).set(body, target);
}

/** Read the last accepted origin command's velocity. Ordinary solver velocities
 * are reset at the endpoint so an uncommanded platform stays still. */
export function getKinematicMotion(world: World, body: BodyHandle, point?: NumericInput) {
  if (getBodyType(world, body) !== 'kinematic-position')
    throw new RangeError('expected kinematic-position body');
  const { linear, angular } = world.bodies.targetMotion?.get(body) ?? {
    linear: [0, 0, 0],
    angular: [0, 0, 0],
  };
  const offset =
    point === undefined
      ? undefined
      : sub(readWorldVector(world, 'point', point), bodyPose(world, body).position);
  return {
    linearVelocity: linear.slice(0, world.dims),
    angularVelocity: angular.slice(world.dims === 2 ? 2 : 0),
    ...(offset && { pointVelocity: add(linear, cross(angular, offset)).slice(0, world.dims) }),
  };
}

type Target = NonNullable<World['targets']> extends Map<BodyHandle, infer T> ? T : never;
function halfTurn(world: World, start: readonly number[], target: Target) {
  const delta = quaternionMultiply(target.rotation, quaternionConjugate([...start]));
  // Spatial origin commands use the quaternion lift chosen by the author.
  // A pure sign flip has no axis and represents stationary orientation.
  if (world.dims === 3 && target.angularStepLimit !== undefined && delta[0]! < 0) {
    const axis = delta.slice(1),
      n = length(axis);
    return n < 4 * Number.EPSILON ? [0, 0, 0] : scale(axis, Math.atan2(n, delta[0]!) / n);
  }
  return quaternionLog(delta[0]! < 0 ? neg(delta) : delta).slice(1);
}

/** Keep the chosen spatial turn when a world step is subdivided. */
export function targetRotationAt(
  world: World,
  start: readonly number[],
  target: Target,
  t: number
) {
  if (world.dims === 2 || target.angularStepLimit === undefined)
    return quaternionSlerp([...start], target.rotation, t);
  const turn = quaternionExp([0, ...scale(halfTurn(world, start, target), t)]);
  return quaternionNormalize(quaternionMultiply(turn, [...start]));
}

/** Prepare motion toward the pending body targets. */
export function startTargets(world: World, dt: number): void {
  if (!world.targets) return;
  const { typeIndex, fields } = world.bodies;
  const targets = world.bodies.disabled
    ? [...world.targets].filter(([body]) => !world.bodies.disabled!.has(body))
    : world.targets;
  const updates = Array.from(targets, ([h, target]) => {
    const slot = requireSlot(world.bodies, h);
    const pose = bodyPose(world, h);
    let spin = scale(halfTurn(world, pose.rotation, target), 2 / dt);
    if (target.angularStepLimit !== undefined) {
      const speed = length(spin),
        limit = target.angularStepLimit / dt;
      if (speed > limit) spin = scale(spin, limit / speed);
    }
    const velocity = scale(sub(target.position, pose.position), 1 / dt);
    if (![...velocity, ...spin].every(Number.isFinite))
      throw new RangeError('kinematic target velocity overflow');
    return { slot, spin, velocity };
  });
  for (const { slot, spin, velocity } of updates) {
    typeIndex[slot] = moving;
    fields.linearVelocity.set(velocity, 3 * slot);
    fields.angularVelocity.set(spin, 3 * slot);
  }
}

/** Finalize target poses at the end of the step. */
export function finishTargets(world: World): void {
  const history = world.bodies.targetMotion;
  if (history) {
    for (const body of history.keys()) if (!world.bodies.disabled?.has(body)) history.delete(body);
    if (!history.size) delete world.bodies.targetMotion;
  }
  if (!world.targets) return;
  const { typeIndex, fields } = world.bodies;
  for (const [h, target] of world.targets) {
    if (world.bodies.disabled?.has(h)) continue;
    const slot = requireSlot(world.bodies, h);
    if (target.angularStepLimit !== undefined)
      (world.bodies.targetMotion ??= new Map()).set(h, {
        linear: Array.from(fields.linearVelocity.subarray(3 * slot, 3 * slot + 3)),
        angular: Array.from(fields.angularVelocity.subarray(3 * slot, 3 * slot + 3)),
      });
    typeIndex[slot] = prescribed;
    fields.position.set(target.position, 3 * slot);
    fields.rotation.set(target.rotation, 4 * slot);
    fields.linearVelocity.fill(0, 3 * slot, 3 * slot + 3);
    fields.angularVelocity.fill(0, 3 * slot, 3 * slot + 3);
    world.targets.delete(h);
  }
  if (!world.targets.size) delete world.targets;
}
