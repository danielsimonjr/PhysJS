/**
 * Adding, removing and reading bodies. Descriptor checks, defaults and the
 * per-field accessors are generated from `BODY_FIELDS` and `BODY_TYPES`.
 */

import { quaternionMultiply, quaternionNormalize } from '@danielsimonjr/mathts-functions';
import {
  BODY_FIELDS,
  BODY_TYPES,
  type BodyDescriptor,
  type BodyFieldName,
  type BodyFieldRecord,
  type BodyHandle,
  type BodyTypeName,
  type BodyTypeRecord,
  type DescriptorFieldName,
  type NumericInput,
  type NumericOutput,
  type World,
} from '@danielsimonjr/physjs-core';
import { reconnectBoxJoints } from '../dynamics/box-topology';
import { constrainVelocity } from './mobility';
import { resolveInertia } from './inertia';
import { wakeSlot } from '../dynamics/sleep';
import { resetBodyShafts } from '../joints/shafts';
import { removeBodyJoints } from '../joints/joints';
import { detachVoxelNeighbors } from './voxels';
import { refreshBodyCollisions, removeBodyColliders } from './colliders';
import { markQueryBodyDirty } from '../collision/query-bvh';
import { packHandle, requireSlot, slotOf } from './handles';
import { deleteUserData, getUserData, setUserData } from './user-data';
import { FIELD_NAMES, allocateSlot, readColumn, releaseSlot, writeColumn } from './storage';
import { isPlanar, PLANAR_VIEWS, readWorldValue } from './planar';
import { rejectUnknownKeys, requireRecord } from './validate';

const DESCRIPTOR_FIELDS = FIELD_NAMES.filter(
  (name) => BODY_FIELDS[name].descriptor
) as DescriptorFieldName[];
const DESCRIPTOR_KEYS: ReadonlySet<string> = new Set([
  'type',
  'enabled',
  'massFrame',
  'inertiaTensor',
  'userData',
  ...DESCRIPTOR_FIELDS,
]);
/** Each derived column with the column it is the reciprocal of. */
const DERIVED_FIELDS = FIELD_NAMES.flatMap((name) => {
  const field: BodyFieldRecord = BODY_FIELDS[name];
  return field.role === 'derived' && field.derivedFrom !== undefined
    ? [{ name, source: field.derivedFrom as BodyFieldName, components: field.components }]
    : [];
});
const TYPE_INDEX = new Map<string, number>(BODY_TYPES.map((row, index) => [row.name, index]));

function typeRow(world: World, slot: number): BodyTypeRecord {
  return BODY_TYPES[world.bodies.typeIndex[slot]!]!;
}

/** Checks one descriptor or setter value against its field row and the body type. */
function readField(
  world: World,
  name: DescriptorFieldName,
  value: unknown,
  row: BodyTypeRecord
): number[] {
  const field: (typeof BODY_FIELDS)[BodyFieldName] = BODY_FIELDS[name];
  const values = readWorldValue(world, name, value, field, field.planar);
  if (field.role === 'velocity' && !row.integrates && values.some((x) => x !== 0)) {
    throw new RangeError(
      `${name} must be zero on a ${row.name} body, which does not integrate velocity`
    );
  }
  if ('normalize' in field && field.normalize === 'quaternion') {
    try {
      return quaternionNormalize(values);
    } catch (cause) {
      throw new RangeError(`${name} must be a non-zero quaternion [w, x, y, z]`, { cause });
    }
  }
  return values;
}

/** Recomputes the derived columns (reciprocals of mass and inertia) of `slot`. */
export function refreshDerived(world: World, slot: number): void {
  const { fields } = world.bodies;
  for (const { name, source, components } of DERIVED_FIELDS) {
    const from = fields[source];
    const target = fields[name];
    const offset = slot * components;
    for (let k = 0; k < components; k++) target[offset + k] = 1 / from[offset + k]!;
  }
}

/**
 * Writes collider-derived mass and principal inertia into a dynamic body's
 * columns. Returns false, leaving the columns alone, on a body that is not
 * dynamic (its mass stays infinite).
 */
export function writeMassProperties(
  world: World,
  slot: number,
  mass: number,
  inertia: readonly number[]
): boolean {
  if (!typeRow(world, slot).dynamic) return false;
  writeColumn(world.bodies, 'mass', slot, [mass]);
  writeColumn(world.bodies, 'inertia', slot, inertia);
  return true;
}

/**
 * Adds a body and returns its handle.
 *
 * ```ts
 * const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, 5, 0] });
 * ```
 *
 * Omitted fields take their `BODY_FIELDS` defaults. Mass and inertia are used
 * only by dynamic bodies; a dynamic body takes them from `addCollider` (by
 * density, through MathTS `massProperties`) or from explicit `mass` and
 * `inertia`. The whole descriptor is checked before anything is
 * stored, so a rejected descriptor leaves the world unchanged.
 */
export function addBody(world: World, descriptor: BodyDescriptor): BodyHandle {
  requireRecord('body descriptor', descriptor);
  rejectUnknownKeys('body descriptor', descriptor, DESCRIPTOR_KEYS);
  if (descriptor.enabled !== undefined && typeof descriptor.enabled !== 'boolean')
    throw new TypeError('body enabled must be boolean');
  if (
    descriptor.massFrame !== undefined &&
    descriptor.massFrame !== 'principal' &&
    descriptor.massFrame !== 'automatic'
  )
    throw new TypeError('massFrame must be principal or automatic');
  const typeIndex = TYPE_INDEX.get(descriptor.type);
  if (typeIndex === undefined) {
    const known = BODY_TYPES.map((row) => row.name).join(', ');
    throw new RangeError(`body type must be one of ${known}; got ${String(descriptor.type)}`);
  }
  const row: BodyTypeRecord = BODY_TYPES[typeIndex]!;
  if (descriptor.inertiaTensor !== undefined && descriptor.inertia !== undefined)
    throw new RangeError('specify either inertia or inertiaTensor, not both');
  const resolvedTensor =
    descriptor.inertiaTensor !== undefined
      ? resolveInertia(world, descriptor.inertiaTensor, 'pseudoinverse', true)
      : undefined;
  const given = new Map<BodyFieldName, readonly number[]>();
  for (const name of DESCRIPTOR_FIELDS) {
    const value = descriptor[name];
    if (value === undefined) continue;
    const values = readField(world, name, value, row);
    if (BODY_FIELDS[name].role === 'massProperty' && !row.dynamic) continue;
    given.set(name, values);
  }
  let initialFrame: { position: number[]; rotation: number[] } | undefined;
  if (resolvedTensor && row.dynamic) {
    given.set('inertia', resolvedTensor.inertia);
    const q = resolvedTensor.rotation;
    const isIdentity = q[0] === 1 && q[1] === 0 && q[2] === 0 && q[3] === 0;
    if (!isIdentity) {
      initialFrame = { position: [0, 0, 0], rotation: [...q] };
      const authoredRot = given.get('rotation') ?? BODY_FIELDS.rotation.initial;
      given.set('rotation', quaternionNormalize(quaternionMultiply([...authoredRot], [...q])));
    }
  }
  const store = world.bodies;
  const slot = allocateSlot(store);
  store.typeIndex[slot] = typeIndex;
  for (const name of FIELD_NAMES) {
    writeColumn(store, name, slot, given.get(name) ?? BODY_FIELDS[name].initial);
  }
  refreshDerived(world, slot);
  const h = packHandle(slot, store.generation[slot]!);
  if (initialFrame) (store.massFrames ??= new Map()).set(h, initialFrame);
  else if (descriptor.massFrame === 'automatic')
    (store.massFrames ??= new Map()).set(h, { position: [0, 0, 0], rotation: [1, 0, 0, 0] });
  if (resolvedTensor?.rawTensor && row.dynamic) setRawInertia(world, h, resolvedTensor.rawTensor);
  if (descriptor.enabled === false) (store.disabled ??= new Map()).set(h, true);
  if (descriptor.userData !== undefined) setUserData(world, 'bodies', h, descriptor.userData);
  return h;
}

/** Read the application metadata associated with a live body, or `undefined`. */
export function getBodyUserData(world: World, body: BodyHandle): unknown {
  requireSlot(world.bodies, body);
  return getUserData(world, 'bodies', body);
}

/** Set or clear (`undefined`) the application metadata associated with a live body. */
export function setBodyUserData(world: World, body: BodyHandle, value: unknown): void {
  requireSlot(world.bodies, body);
  setUserData(world, 'bodies', body, value);
}

/** Store or clear the raw symmetrized 3x3 inertia tensor for readback. */
export function setRawInertia(
  world: World,
  body: BodyHandle,
  tensor: readonly number[] | undefined
): void {
  if (tensor !== undefined) {
    (world.bodies.rawInertia ??= new Map()).set(body, [...tensor]);
  } else {
    const map = world.bodies.rawInertia;
    if (map?.delete(body) && !map.size) delete world.bodies.rawInertia;
  }
}

function forgetDisabled(world: World, h: BodyHandle) {
  const paused = world.bodies.disabled;
  if (paused?.delete(h) && paused.size === 0) delete world.bodies.disabled;
}

/** A sleeping body participates in collision detection. A disabled body does not. */
export function isBodyEnabled(world: World, body: BodyHandle): boolean {
  requireSlot(world.bodies, body);
  return !world.bodies.disabled?.has(body);
}

/** Pause or resume one rigid body without destroying its colliders, constraints or motion. */
export function setBodyEnabled(world: World, body: BodyHandle, enabled: boolean): void {
  changeBodyEnabled(world, body, enabled, false);
}

/** Native replay retains the last joint reaction in the disabled solver set. */
export function changeBodyEnabled(
  world: World,
  body: BodyHandle,
  enabled: boolean,
  retainReaction: boolean
): void {
  if (typeof enabled !== 'boolean') throw new TypeError('body enabled must be boolean');
  if (isBodyEnabled(world, body) === enabled) return;
  refreshBodyCollisions(world, body);
  if (enabled) forgetDisabled(world, body);
  else (world.bodies.disabled ??= new Map()).set(body, true);
  markQueryBodyDirty(world, body);
  reconnectBoxJoints(world, body, enabled);
  wakeSlot(world, requireSlot(world.bodies, body));
  if (
    world.joints.planetaries ||
    world.joints.clutches ||
    world.joints.torqueConverters ||
    world.joints.shaftEngines ||
    world.joints.shaftGearboxes
  )
    resetBodyShafts(world, body);
  for (const [id, joint] of world.joints.byHandle) {
    if (joint.bodyA !== body && joint.bodyB !== body) continue;
    const other = joint.bodyA === body ? joint.bodyB : joint.bodyA;
    if (!world.bodies.disabled?.has(other)) wakeSlot(world, requireSlot(world.bodies, other));
    if (joint.reaction && !retainReaction) {
      const { reaction: _reaction, ...rest } = joint;
      world.joints.byHandle.set(id, rest);
    }
  }
}

/** Removes a body. Its handle, and every copy of it, becomes invalid. */
export function removeBody(world: World, handle: BodyHandle): void {
  const slot = requireSlot(world.bodies, handle);
  detachVoxelNeighbors(world, handle);
  forgetDisabled(world, handle);
  const frames = world.bodies.massFrames;
  if (frames?.delete(handle) && !frames.size) delete world.bodies.massFrames;
  world.targets?.delete(handle);
  const history = world.bodies.targetMotion;
  if (history?.delete(handle) && !history.size) delete world.bodies.targetMotion;
  world.locks?.delete(handle);
  const extra = world.bodies.additionalMass;
  if (extra?.delete(handle) && !extra.size) delete world.bodies.additionalMass;
  setRawInertia(world, handle, undefined);
  const loads = world.bodies.persistentLoads;
  if (loads?.delete(handle) && !loads.size) delete world.bodies.persistentLoads;
  deleteUserData(world, 'bodies', handle);
  world.solver.freshContacts?.delete(handle);
  world.solver.bodyOptions?.delete(handle);
  removeBodyColliders(world, handle);
  removeBodyJoints(world, handle);
  releaseSlot(world.bodies, slot);
}

/** Whether `handle` names a live body of `world`. */
export function hasBody(world: World, handle: BodyHandle): boolean {
  return slotOf(world.bodies, handle) >= 0;
}

/** Number of live bodies. */
export function bodyCount(world: World): number {
  return world.bodies.live;
}

/** The body's type. */
export function getBodyType(world: World, handle: BodyHandle): BodyTypeName {
  return BODY_TYPES[world.bodies.typeIndex[requireSlot(world.bodies, handle)]!]!.name;
}

/** The body's mass, kg; `Infinity` on a body that is not dynamic. */
export function getMass(world: World, handle: BodyHandle): number {
  return world.bodies.fields.mass[requireSlot(world.bodies, handle)]!;
}

/** Reads one body field, into `out` when given (allocation-free) or a new array. */
export interface FieldGetter {
  /** Returns the field in a new array. */
  (world: World, handle: BodyHandle): number[];
  /** Writes the field into `out` and returns it. */
  <T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T;
}

/** Sets one body field after checking it against its `BODY_FIELDS` row, and wakes the body. */
export type FieldSetter = (world: World, handle: BodyHandle, value: NumericInput) => void;

function fieldGetter(name: DescriptorFieldName): FieldGetter {
  const field: BodyFieldRecord = BODY_FIELDS[name];
  const view = PLANAR_VIEWS[field.planar];
  return ((world: World, handle: BodyHandle, out?: NumericOutput) => {
    const slot = requireSlot(world.bodies, handle);
    const planar = isPlanar(world) && field.planar !== 'same';
    const components = planar ? view.schema(field.rule).components : field.components;
    const target = out ?? new Array<number>(components);
    if (target.length < components) {
      throw new TypeError(`${name} needs an out array of length ${components}`);
    }
    if (!planar) return readColumn(world.bodies, name, slot, target);
    const values = view.project(
      readColumn(world.bodies, name, slot, new Array<number>(field.components))
    );
    for (let k = 0; k < components; k++) target[k] = values[k]!;
    return target;
  }) as FieldGetter;
}

function fieldSetter(name: DescriptorFieldName): FieldSetter {
  const pose = name === 'position' || name === 'rotation';
  return (world, handle, value) => {
    const slot = requireSlot(world.bodies, handle);
    writeColumn(world.bodies, name, slot, readField(world, name, value, typeRow(world, slot)));
    if (pose) markQueryBodyDirty(world, handle);
    constrainVelocity(world, handle);
    wakeSlot(world, slot);
  };
}

/** World position of the body, metres; `[x, y]` in a 2-D world. */
export const getPosition: FieldGetter = fieldGetter('position');
/** Orientation: a unit quaternion `[w, x, y, z]`; `[angle]` about +z in a 2-D world. */
export const getRotation: FieldGetter = fieldGetter('rotation');
/** World linear velocity, m/s; `[vx, vy]` in a 2-D world. */
export const getLinearVelocity: FieldGetter = fieldGetter('linearVelocity');
/** World angular velocity, rad/s; `[omega]` about +z in a 2-D world. */
export const getAngularVelocity: FieldGetter = fieldGetter('angularVelocity');
/** Moves the body to a world position, metres. */
export const setPosition: FieldSetter = fieldSetter('position');
/** Sets the orientation: a quaternion `[w, x, y, z]` (normalized), or `[angle]` in 2-D. */
export const setRotation: FieldSetter = fieldSetter('rotation');
/** Sets the world linear velocity, m/s. Must be zero on a body type that does not integrate. */
export const setLinearVelocity: FieldSetter = fieldSetter('linearVelocity');
/** Sets the world angular velocity, rad/s. Must be zero on a body type that does not integrate. */
export const setAngularVelocity: FieldSetter = fieldSetter('angularVelocity');
