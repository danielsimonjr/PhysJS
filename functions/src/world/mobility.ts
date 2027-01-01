import {
  BODY_TYPES,
  BODY_FIELDS,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type BodyTypeName,
  type NumericInput,
  type SolverState,
  type World,
  type WorldOptions,
} from '@danielsimonjr/physjs-core';
import { resetBroadphaseTree } from '../collision/broadphase';
import { resolveSolverOptions } from './create-world';
import { emit } from './events';
import { getBodyType, refreshDerived, setRawInertia, writeMassProperties } from './bodies';
import { clearBodyImpulses, recomputeMass, reframeBodyForMass } from './colliders';
import {
  rawTensorInBody,
  readManualMass,
  resolveInertia,
  type SingularInertiaPolicy,
} from './inertia';
import { packHandle, requireSlot } from './handles';
import { readWorldVector } from './planar';
import { readValue, rejectUnknownKeys, requireRecord } from './validate';
import { wakeSlot } from '../dynamics/sleep';
import { markQueryBodyDirty } from '../collision/query-bvh';

/** Restrictions on body motion by axis. */
export interface AxisLocks {
  /** One flag per world axis. */
  readonly translation?: readonly boolean[];
  /** Lock every rotation or select world axes [x, y, z] in 3D, [z] in 2D. */
  readonly rotation?: boolean | readonly boolean[];
}

/** Options for {@link setAxisLocks}. */
export interface SetAxisLocksOptions {
  /**
   * Allow storing locks on static or kinematic bodies. They stop a
   * `kinematic-velocity` body on the locked axes at once. A `kinematic-position`
   * body still reaches its target. Keep them through a later type change with
   * {@link SetBodyTypeOptions.preserveLocks}. Default false.
   */
  readonly allowPrescribed?: boolean;
}

/** Options for {@link setBodyType}. */
export interface SetBodyTypeOptions {
  /**
   * Preserve existing motion locks across body type transitions instead of
   * clearing them. They also act on a `kinematic-velocity` body. Default false.
   */
  readonly preserveLocks?: boolean;
}

const lockKeys = new Set(['translation', 'rotation']);
const setAxisLocksOptionKeys = new Set(['allowPrescribed']);
const setBodyTypeOptionKeys = new Set(['preserveLocks']);

function flags(input: unknown, length: number): boolean[] {
  if (!Array.isArray(input) || input.length !== length)
    throw new RangeError('invalid motion locks');
  const copy = [...input];
  if (copy.some((x) => typeof x !== 'boolean')) throw new RangeError('invalid motion locks');
  return copy;
}

/** Replace the body's world-axis locks, clearing omitted axes. */
export function setAxisLocks(
  world: World,
  body: BodyHandle,
  locks: AxisLocks,
  options?: SetAxisLocksOptions
): void {
  let allowPrescribed = false;
  if (options !== undefined) {
    requireRecord('axis lock options', options);
    rejectUnknownKeys('axis lock options', options, setAxisLocksOptionKeys);
    if (options.allowPrescribed !== undefined) {
      if (typeof options.allowPrescribed !== 'boolean')
        throw new TypeError('allowPrescribed must be boolean');
      allowPrescribed = options.allowPrescribed;
    }
  }
  if (!allowPrescribed && getBodyType(world, body) !== 'dynamic')
    throw new RangeError('expected dynamic body');
  installAxisLocks(world, body, locks);
}

/** Box recordings retain locks on prescribed bodies across future type changes. */
export function installAxisLocks(
  world: World,
  body: BodyHandle,
  locks: AxisLocks,
  keepVelocity = false
): void {
  const slot = requireSlot(world.bodies, body);
  requireRecord('motion locks', locks);
  rejectUnknownKeys('motion locks', locks, lockKeys);
  const translation =
    locks.translation === undefined
      ? Array<boolean>(world.dims).fill(false)
      : flags(locks.translation, world.dims);
  let rotation: boolean | boolean[] = false;
  if (typeof locks.rotation === 'boolean') rotation = locks.rotation;
  else if (locks.rotation !== undefined) {
    const axes = flags(locks.rotation, world.dims === 3 ? 3 : 1);
    if (axes.every(Boolean)) rotation = true;
    else if (axes.some(Boolean)) rotation = axes;
  }
  if (!rotation && !translation.some(Boolean)) world.locks?.delete(body);
  else (world.locks ??= new Map()).set(body, { translation, rotation });
  if (!keepVelocity) constrainVelocity(world, body);
  clearBodyImpulses(world, body);
  wakeSlot(world, slot);
}

/** Read a copy. Fully locked and fully free rotation use the boolean form. */
export function getAxisLocks(world: World, body: BodyHandle): Required<AxisLocks> {
  requireSlot(world.bodies, body);
  const lock = world.locks?.get(body);
  if (!lock) return { translation: Array<boolean>(world.dims).fill(false), rotation: false };
  return {
    translation: [...lock.translation],
    rotation: typeof lock.rotation === 'boolean' ? lock.rotation : [...lock.rotation],
  };
}

/** Apply the active axis locks to body velocity. */
export function constrainVelocity(world: World, body: BodyHandle): void {
  const lock = world.locks?.get(body);
  if (!lock) return;
  const i = 3 * requireSlot(world.bodies, body);
  const { angularVelocity, linearVelocity } = world.bodies.fields;
  projectLockedVelocity(lock, linearVelocity, angularVelocity, i);
}

/** Apply a velocity projection to world columns or a pair of solver vectors. */
export function projectLockedVelocity(
  lock: Required<AxisLocks>,
  linearVelocity: Float64Array | number[],
  angularVelocity: Float64Array | number[],
  i = 0
) {
  if (lock.rotation === true) angularVelocity.fill(0, i, i + 3);
  else if (lock.rotation)
    lock.rotation.forEach((x, k) => {
      if (x) angularVelocity[i + k] = 0;
    });
  lock.translation.forEach((x, k) => {
    if (x) linearVelocity[i + k] = 0;
  });
}

/** Read world gravity in m/s^2 (`[gx, gy]` in 2D, `[gx, gy, gz]` in 3D). */
export function getGravity(world: World): number[] {
  return Array.from(world.gravity.subarray(0, world.dims));
}

/** Update world gravity and optionally wake bodies. */
export function setGravity(world: World, gravity: NumericInput, wake = true): void {
  world.gravity.set(readWorldVector(world, 'gravity', gravity));
  if (wake)
    for (let i = 0; i < world.bodies.size; i++)
      if (world.bodies.alive[i] && world.bodies.fields.asleep[i]) wakeSlot(world, i);
}

/** Put a body to sleep. */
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
export function setBodyType(
  world: World,
  body: BodyHandle,
  type: BodyTypeName,
  options?: SetBodyTypeOptions
): void {
  let preserveLocks = false;
  if (options !== undefined) {
    requireRecord('body type options', options);
    rejectUnknownKeys('body type options', options, setBodyTypeOptionKeys);
    if (options.preserveLocks !== undefined) {
      if (typeof options.preserveLocks !== 'boolean')
        throw new TypeError('preserveLocks must be boolean');
      preserveLocks = options.preserveLocks;
    }
  }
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
      if (type === 'kinematic-position' && world.bodies.massFrames?.has(body))
        recomputeMass(world, body);
      fields.mass[slot] = Infinity;
      fields.inertia.fill(Infinity, 3 * slot, 3 * slot + 3);
      refreshDerived(world, slot);
    }
  } catch (error) {
    typeIndex[slot] = before;
    throw error;
  }
  setRawInertia(world, body, undefined);
  clearBodyImpulses(world, body);
  if (preserveLocks) {
    if (type === 'dynamic') constrainVelocity(world, body);
  } else {
    world.locks?.delete(body);
  }
  world.targets?.delete(body);
  const history = world.bodies.targetMotion;
  if (history?.delete(body) && !history.size) delete world.bodies.targetMotion;
  world.solver.bodyOptions?.delete(body);
  const loads = world.bodies.persistentLoads;
  if (loads?.delete(body) && !loads.size) delete world.bodies.persistentLoads;
  for (const v of [fields.force, fields.torque]) v.fill(0, 3 * slot, 3 * slot + 3);
  if (!BODY_TYPES[index]!.integrates) {
    fields.linearVelocity.fill(0, 3 * slot, 3 * slot + 3);
    fields.angularVelocity.fill(0, 3 * slot, 3 * slot + 3);
  }
  markQueryBodyDirty(world, body);
  wakeSlot(world, slot);
}

/** Optional manual mass-frame and singular-inertia settings for {@link setMassProperties}. */
export interface MassPropertiesOptions {
  /** Centre of mass in the authored body frame (metres). Defaults to current frame centre. */
  readonly centerOfMass?: NumericInput;
  /** How rank-deficient 3x3 or zero-diagonal tensors are inverted. Default `'pseudoinverse'`. */
  readonly singular?: SingularInertiaPolicy;
}

const MASS_OPTIONS_KEYS: ReadonlySet<string> = new Set(['centerOfMass', 'singular']);

/**
 * Override collider-derived mass and inertia until the next mass-bearing collider edit.
 *
 * Accepts `mass === 0` or `Infinity` for spin-only dynamic bodies (`inverseMass === 0`),
 * diagonal principal moments (including `0` or `Infinity` entries for locked/singular axes),
 * and full symmetric positive-semidefinite 3x3 inertia tensors (9 row-major entries in 3D),
 * which are diagonalized into principal moments and the body's mass frame.
 */
export function setMassProperties(
  world: World,
  body: BodyHandle,
  mass: number,
  inertia: NumericInput,
  options?: MassPropertiesOptions
): void {
  const slot = requireSlot(world.bodies, body);
  if (options !== undefined) {
    const raw: unknown = options;
    requireRecord('mass properties options', raw);
    rejectUnknownKeys('mass properties options', raw, MASS_OPTIONS_KEYS);
  }
  const storedMass = readManualMass(mass);
  const resolved = resolveInertia(world, inertia, options?.singular);
  const centerOfMass =
    options?.centerOfMass !== undefined
      ? readWorldVector(world, 'centerOfMass', options.centerOfMass)
      : undefined;
  if (!BODY_TYPES[world.bodies.typeIndex[slot]!]!.dynamic)
    throw new RangeError('expected dynamic body');

  const needsReframe = resolved.isMatrix || centerOfMass !== undefined;
  let commitFrame: (() => void) | undefined;
  if (needsReframe) {
    const current = world.bodies.massFrames?.get(body);
    const targetFrame = {
      position: centerOfMass ?? (current ? [...current.position] : [0, 0, 0]),
      rotation: resolved.isMatrix
        ? [...resolved.rotation]
        : current
          ? [...current.rotation]
          : [1, 0, 0, 0],
    };
    const isIdentity =
      targetFrame.position.every((x) => x === 0) &&
      targetFrame.rotation[0] === 1 &&
      targetFrame.rotation[1] === 0 &&
      targetFrame.rotation[2] === 0 &&
      targetFrame.rotation[3] === 0;
    if (current || !isIdentity) commitFrame = reframeBodyForMass(world, body, targetFrame);
  }

  commitFrame?.();
  writeMassProperties(world, slot, storedMass, resolved.inertia);
  // Three moments are along the principal axes of the mass frame. A matrix is in body axes.
  const frame = resolved.isMatrix ? undefined : world.bodies.massFrames?.get(body)?.rotation;
  setRawInertia(world, body, rawTensorInBody(resolved.rawTensor, frame));
  refreshDerived(world, slot);
  clearBodyImpulses(world, body);
  wakeSlot(world, slot);
}

/** Read linear and angular damping coefficients (1/s) for a body. */
export function getDamping(world: World, body: BodyHandle): { linear: number; angular: number } {
  const slot = requireSlot(world.bodies, body);
  return {
    linear: world.bodies.fields.linearDamping[slot]!,
    angular: world.bodies.fields.angularDamping[slot]!,
  };
}

/** Set linear and angular damping for a body. */
export function setDamping(world: World, body: BodyHandle, linear: number, angular: number): void {
  const slot = requireSlot(world.bodies, body);
  readValue('linearDamping', linear, BODY_FIELDS.linearDamping);
  readValue('angularDamping', angular, BODY_FIELDS.angularDamping);
  world.bodies.fields.linearDamping[slot] = linear;
  world.bodies.fields.angularDamping[slot] = angular;
  wakeSlot(world, slot);
}

/** Read the gravity multiplier for a body. */
export function getGravityScale(world: World, body: BodyHandle): number {
  const slot = requireSlot(world.bodies, body);
  return world.bodies.fields.gravityScale[slot]!;
}

/** Set the gravity multiplier for a body. */
export function setGravityScale(world: World, body: BodyHandle, scale: number): void {
  const slot = requireSlot(world.bodies, body);
  world.bodies.fields.gravityScale[slot] = readValue(
    'gravityScale',
    scale,
    BODY_FIELDS.gravityScale
  )[0]!;
  wakeSlot(world, slot);
}

/** Return a copy of the world's resolved contact solver and sleep settings. */
export function getWorldSolverOptions(world: World): NonNullable<SolverState['options']> {
  return {
    ...(world.solver.options ?? { ...SOLVER_DEFAULTS, warmStart: true, sleeping: true }),
  };
}

/**
 * Update world-level solver, threshold and sleep settings atomically at runtime.
 * Disabling sleep wakes all sleeping bodies immediately; disabling warm starts
 * clears the impulse cache.
 */
export function setWorldSolverOptions(
  world: World,
  patch: Partial<NonNullable<WorldOptions['solver']>>
): void {
  const raw: unknown = patch;
  requireRecord('solver', raw);
  const current = getWorldSolverOptions(world);
  const merged = { ...current, ...patch };
  const next = resolveSolverOptions(merged);
  Object.assign(world.solver, { options: next });
  if (next.warmStart === false) world.solver.cache.clear();
  if (next.sleeping === false) {
    for (let i = 0; i < world.bodies.size; i++) {
      if (world.bodies.alive[i] && world.bodies.fields.asleep[i]) wakeSlot(world, i);
    }
  }
  if (next.broadphase !== current.broadphase) {
    resetBroadphaseTree(world);
    world.broadphase.order.length = 0;
  }
  if (next.recycleContacts === false) delete world.solver.manifolds;
  if (next.cacheContactSimplices === false) delete world.solver.contactSimplices;
}

/** Read the active axis restrictions for a body slot. */
export function locksAt(world: World, slot: number) {
  return world.locks?.get(packHandle(slot, world.bodies.generation[slot]!));
}
