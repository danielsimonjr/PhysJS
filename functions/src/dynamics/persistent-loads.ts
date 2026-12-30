import {
  BODY_FIELDS,
  type BodyHandle,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose } from '../collision/pose';
import { add, cross, sub } from '../collision/vector';
import { getBodyType } from '../world/bodies';
import { packHandle, requireSlot } from '../world/handles';
import { readWorldValue, readWorldVector } from '../world/planar';
import { rejectUnknownKeys, requireRecord } from '../world/validate';
import { wakeSlot } from './sleep';

/** A world-space force in N and/or torque in N m held across simulation steps. */
export interface PersistentLoad {
  readonly force?: NumericInput;
  readonly torque?: NumericInput;
  /** Evaluate the moment of the force about the current centre of mass once, when assigned. */
  readonly point?: NumericInput;
}

const keys = new Set(['force', 'point', 'torque']);
const zero = [0, 0, 0];

/** Look up the current persistent force and torque without allocating on the hot path. */
export function loadAtSlot(world: World, slot: number) {
  const store = world.bodies;
  return store.persistentLoads?.get(packHandle(slot, store.generation[slot]!));
}

/** Read independent copies of the persistent components, excluding gravity and one-step loads. */
export function getPersistentLoad(world: World, body: BodyHandle) {
  requireSlot(world.bodies, body);
  const state = world.bodies.persistentLoads?.get(body);
  return {
    force: (state?.force ?? zero).slice(0, world.dims),
    torque: (state?.torque ?? zero).slice(world.dims === 2 ? 2 : 0),
  };
}

function writeLoad(
  world: World,
  body: BodyHandle,
  load: PersistentLoad,
  wake: boolean,
  accumulate: boolean
) {
  const slot = requireSlot(world.bodies, body);
  if (getBodyType(world, body) !== 'dynamic') throw new RangeError('expected dynamic body');
  if (typeof wake !== 'boolean') throw new TypeError('wake must be boolean');
  requireRecord('persistent load', load as unknown);
  rejectUnknownKeys('persistent load', load, keys);
  let force = load.force === undefined ? [...zero] : readWorldVector(world, 'force', load.force);
  let torque =
    load.torque === undefined
      ? [...zero]
      : readWorldValue(world, 'torque', load.torque, BODY_FIELDS.torque, 'axial');
  if (load.point !== undefined) {
    if (load.force === undefined) throw new TypeError('point requires a force');
    const offset = sub(readWorldVector(world, 'point', load.point), bodyPose(world, body).position);
    torque = add(torque, cross(offset, force));
  }
  const bodies = world.bodies;
  const before = bodies.persistentLoads?.get(body);
  if (accumulate && before) {
    force = add(before.force, force);
    torque = add(before.torque, torque);
  }
  if (!force.every(Number.isFinite) || !torque.every(Number.isFinite))
    throw new RangeError('persistent load overflow');
  if (force.some(Boolean) || torque.some(Boolean))
    (bodies.persistentLoads ??= new Map()).set(body, { force, torque });
  else if (bodies.persistentLoads?.delete(body) && !bodies.persistentLoads.size)
    delete bodies.persistentLoads;
  if (wake) wakeSlot(world, slot);
}

/** Replace both persistent components. Missing values are zero. */
export function setPersistentLoad(
  world: World,
  body: BodyHandle,
  load: PersistentLoad,
  wake = true
): void {
  writeLoad(world, body, load, wake, false);
}

/** Sum a load into the persistent force and torque. */
export function addPersistentLoad(
  world: World,
  body: BodyHandle,
  load: PersistentLoad,
  wake = true
): void {
  writeLoad(world, body, load, wake, true);
}

/** Clear both components or just one without consuming any one-step accumulators. */
export function clearPersistentLoad(
  world: World,
  body: BodyHandle,
  component: 'force' | 'torque' | 'both' = 'both',
  wake = true
): void {
  const { force, torque } = getPersistentLoad(world, body);
  if (component !== 'both' && component !== 'force' && component !== 'torque')
    throw new TypeError('invalid load component');
  setPersistentLoad(
    world,
    body,
    component === 'force' ? { torque } : component === 'torque' ? { force } : {},
    wake
  );
}
