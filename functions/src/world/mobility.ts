import {
  BODY_TYPES,
  BODY_FIELDS,
  type BodyHandle,
  type BodyTypeName,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { emit } from './events';
import { getBodyType, refreshDerived, writeMassProperties } from './bodies';
import { recomputeMass } from './colliders';
import { packHandle, requireSlot } from './handles';
import { readWorldValue, readWorldVector } from './planar';
import { readValue } from './validate';
import { wakeSlot } from '../dynamics/sleep';

export interface AxisLocks {
  /** One flag per world axis. */
  readonly translation?: readonly boolean[];
  /** Prevent all rotation. Use principal inertia Infinity for individual local axes. */
  readonly rotation?: boolean;
}

export function setAxisLocks(world: World, body: BodyHandle, locks: AxisLocks): void {
  const slot = requireSlot(world.bodies, body);
  if (getBodyType(world, body) !== 'dynamic') throw new RangeError('expected dynamic body');
  const translation = locks.translation ?? Array<boolean>(world.dims).fill(false);
  if (
    !Array.isArray(translation) ||
    translation.length !== world.dims ||
    Array.from(translation).some((x) => typeof x !== 'boolean') ||
    (locks.rotation !== undefined && typeof locks.rotation !== 'boolean')
  )
    throw new RangeError('invalid motion locks');
  if (!locks.rotation && !translation.some(Boolean)) world.locks?.delete(body);
  else
    (world.locks ??= new Map()).set(body, {
      translation: [...translation],
      rotation: locks.rotation ?? false,
    });
  constrainVelocity(world, body);
  wakeSlot(world, slot);
}

export function constrainVelocity(world: World, body: BodyHandle): void {
  const lock = world.locks?.get(body);
  if (!lock) return;
  const i = 3 * requireSlot(world.bodies, body);
  const { angularVelocity, linearVelocity } = world.bodies.fields;
  if (lock.rotation) angularVelocity.fill(0, i, i + 3);
  lock.translation.forEach((x, k) => {
    if (x) linearVelocity[i + k] = 0;
  });
}

export function setGravity(world: World, gravity: NumericInput, wake = true): void {
  world.gravity.set(readWorldVector(world, 'gravity', gravity));
  if (wake)
    for (let i = 0; i < world.bodies.size; i++)
      if (world.bodies.alive[i] && world.bodies.fields.asleep[i]) wakeSlot(world, i);
}

export function sleepBody(world: World, body: BodyHandle): void {
  const slot = requireSlot(world.bodies, body);
  const fields = world.bodies.fields;
  if (getBodyType(world, body) !== 'dynamic' || fields.asleep[slot]) return;
  for (const v of [fields.linearVelocity, fields.angularVelocity, fields.force, fields.torque])
    v.fill(0, 3 * slot, 3 * slot + 3);
  fields.asleep[slot] = 1;
  emit(world, { type: 'sleep', body });
}

/** Change the motion model. Returning to dynamic derives fresh mass from the current shapes. */
export function setBodyType(world: World, body: BodyHandle, type: BodyTypeName): void {
  const slot = requireSlot(world.bodies, body);
  const index = BODY_TYPES.findIndex((r) => r.name === type);
  if (index < 0) throw new RangeError('unknown body type');
  const { fields, typeIndex } = world.bodies;
  const before = typeIndex[slot]!;
  if (before === index) return;
  typeIndex[slot] = index;
  try {
    if (type === 'dynamic') recomputeMass(world, body);
    else {
      fields.mass[slot] = Infinity;
      fields.inertia.fill(Infinity, 3 * slot, 3 * slot + 3);
      refreshDerived(world, slot);
    }
  } catch (error) {
    typeIndex[slot] = before;
    throw error;
  }
  world.locks?.delete(body);
  world.targets?.delete(body);
  for (const v of [fields.force, fields.torque]) v.fill(0, 3 * slot, 3 * slot + 3);
  if (!BODY_TYPES[index]!.integrates) {
    fields.linearVelocity.fill(0, 3 * slot, 3 * slot + 3);
    fields.angularVelocity.fill(0, 3 * slot, 3 * slot + 3);
  }
  wakeSlot(world, slot);
}

/** Override collider-derived values until the next mass-bearing collider edit. */
export function setMassProperties(
  world: World,
  body: BodyHandle,
  mass: number,
  inertia: NumericInput
): void {
  const slot = requireSlot(world.bodies, body);
  readValue('mass', mass, BODY_FIELDS.mass);
  const moments = readWorldValue(world, 'inertia', inertia, BODY_FIELDS.inertia, 'moment');
  if (!writeMassProperties(world, slot, mass, moments))
    throw new RangeError('expected dynamic body');
  refreshDerived(world, slot);
  wakeSlot(world, slot);
}

export function setDamping(world: World, body: BodyHandle, linear: number, angular: number): void {
  const slot = requireSlot(world.bodies, body);
  readValue('linearDamping', linear, BODY_FIELDS.linearDamping);
  readValue('angularDamping', angular, BODY_FIELDS.angularDamping);
  world.bodies.fields.linearDamping[slot] = linear;
  world.bodies.fields.angularDamping[slot] = angular;
  wakeSlot(world, slot);
}

export function setGravityScale(world: World, body: BodyHandle, scale: number): void {
  const slot = requireSlot(world.bodies, body);
  world.bodies.fields.gravityScale[slot] = readValue(
    'gravityScale',
    scale,
    BODY_FIELDS.gravityScale
  )[0]!;
  wakeSlot(world, slot);
}

export function locksAt(world: World, slot: number) {
  return world.locks?.get(packHandle(slot, world.bodies.generation[slot]!));
}
