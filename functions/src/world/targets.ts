import {
  quaternionConjugate,
  quaternionLog,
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
import { scale, sub, neg } from '../collision/vector';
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
    const delta = quaternionMultiply(target.rotation, quaternionConjugate(pose.rotation));
    const spin = scale(quaternionLog(delta[0]! < 0 ? neg(delta) : delta).slice(1), 2 / dt);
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
  if (!world.targets) return;
  const { typeIndex, fields } = world.bodies;
  for (const [h, target] of world.targets) {
    if (world.bodies.disabled?.has(h)) continue;
    const slot = requireSlot(world.bodies, h);
    typeIndex[slot] = prescribed;
    fields.position.set(target.position, 3 * slot);
    fields.rotation.set(target.rotation, 4 * slot);
    fields.linearVelocity.fill(0, 3 * slot, 3 * slot + 3);
    fields.angularVelocity.fill(0, 3 * slot, 3 * slot + 3);
    world.targets.delete(h);
  }
  if (!world.targets.size) delete world.targets;
}
