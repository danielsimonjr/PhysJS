/**
 * Host-side opaque metadata storage (`userData`) for bodies, colliders and joints.
 *
 * Stored in a WeakMap keyed by `World` so `World` itself stays purely structured-cloneable
 * (transactional `step`, `stepContinuous`, worker `postMessage`, `createQueryIndex`, `BoxFrame`
 * all keep exact object/function references and never throw on functions or symbols).
 * `snapshot` / `restore` / `checksum` serialize the snapshotable subset (primitives, `null`,
 * `bigint`, plain objects, arrays, Maps, typed arrays) and safely omit non-serializable values.
 */

import type { BodyHandle, ColliderHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import { slotOf } from './handles';

export interface WorldUserData {
  bodies?: Map<BodyHandle, unknown>;
  colliders?: Map<ColliderHandle, unknown>;
  joints?: Map<JointHandle, unknown>;
}

export type UserDataKind = keyof WorldUserData;

type HandleFor<K extends UserDataKind> = K extends 'bodies'
  ? BodyHandle
  : K extends 'colliders'
    ? ColliderHandle
    : JointHandle;

const STORE = new WeakMap<World, WorldUserData>();
const KNOWN_WORLDS = new WeakSet<World>();
const SNAPSHOT_META = new WeakMap<
  ArrayBufferLike | Uint8Array,
  { source?: World; live?: WorldUserData | undefined; fromClone?: boolean }
>();

/** Mark a world returned by `createWorld` so `snapshot`/`restore` can distinguish live worlds from internal clones. */
export function registerWorld(world: World): void {
  KNOWN_WORLDS.add(world);
}

/** Drop any stored `userData` whose body, collider or joint handle is no longer live in `world`. */
export function pruneUserData(world: World): void {
  const entry = STORE.get(world);
  if (!entry) return;
  if (entry.bodies) {
    for (const handle of entry.bodies.keys()) {
      if (slotOf(world.bodies, handle) < 0) entry.bodies.delete(handle);
    }
    if (!entry.bodies.size) delete entry.bodies;
  }
  if (entry.colliders) {
    for (const handle of entry.colliders.keys()) {
      if (!world.colliders.byHandle.has(handle)) entry.colliders.delete(handle);
    }
    if (!entry.colliders.size) delete entry.colliders;
  }
  if (entry.joints) {
    for (const handle of entry.joints.keys()) {
      if (!world.joints.byHandle.has(handle)) entry.joints.delete(handle);
    }
    if (!entry.joints.size) delete entry.joints;
  }
  if (!entry.bodies && !entry.colliders && !entry.joints) STORE.delete(world);
}

function ensureBucket(world: World): WorldUserData {
  let entry = STORE.get(world);
  if (!entry) {
    entry = {};
    STORE.set(world, entry);
  }
  return entry;
}

export function getUserData<K extends UserDataKind>(
  world: World,
  kind: K,
  handle: HandleFor<K>
): unknown {
  return (STORE.get(world)?.[kind] as Map<number, unknown> | undefined)?.get(handle);
}

export function setUserData<K extends UserDataKind>(
  world: World,
  kind: K,
  handle: HandleFor<K>,
  value: unknown
): void {
  if (value === undefined) {
    deleteUserData(world, kind, handle);
    return;
  }
  const entry = ensureBucket(world);
  let map = entry[kind] as Map<number, unknown> | undefined;
  if (!map) {
    map = new Map<number, unknown>();
    entry[kind] = map as never;
  }
  map.set(handle, value);
}

export function deleteUserData<K extends UserDataKind>(
  world: World,
  kind: K,
  handle: HandleFor<K>
): void {
  const entry = STORE.get(world);
  const map = entry?.[kind] as Map<number, unknown> | undefined;
  if (map?.delete(handle) && !map.size) {
    delete entry![kind];
    if (!entry!.bodies && !entry!.colliders && !entry!.joints) STORE.delete(world);
  }
}

/** Whether a value can be faithfully encoded by the binary snapshot codec without cycles. */
export function isSnapshotable(value: unknown, seen = new Set<unknown>()): boolean {
  if (
    value === undefined ||
    value === null ||
    typeof value === 'boolean' ||
    typeof value === 'number' ||
    typeof value === 'string' ||
    typeof value === 'bigint'
  )
    return true;
  if (typeof value !== 'object') return false;
  if (value instanceof Float64Array || value instanceof Uint32Array || value instanceof Uint8Array)
    return true;
  if (seen.has(value)) return false;
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      for (const item of value) if (!isSnapshotable(item, seen)) return false;
      return true;
    }
    if (value instanceof Map) {
      for (const [k, v] of value) {
        if (!isSnapshotable(k, seen) || !isSnapshotable(v, seen)) return false;
      }
      return true;
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return false;
    for (const key of Object.keys(value)) {
      if (!isSnapshotable((value as Record<string, unknown>)[key], seen)) return false;
    }
    return true;
  } finally {
    seen.delete(value);
  }
}

const NULL_KEY = '__physjs_userdata_null__';
const ESCAPE_KEY = '__physjs_userdata_escape__';

function encodeSnapshotValue(value: unknown): unknown {
  if (value === null) return { [NULL_KEY]: true };
  if (
    value === undefined ||
    typeof value !== 'object' ||
    value instanceof Float64Array ||
    value instanceof Uint32Array ||
    value instanceof Uint8Array
  )
    return value;
  if (Array.isArray(value)) return value.map(encodeSnapshotValue);
  if (value instanceof Map) {
    const out = new Map<unknown, unknown>();
    for (const [k, v] of value) out.set(encodeSnapshotValue(k), encodeSnapshotValue(v));
    return out;
  }
  const fields = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  let needsEscape = false;
  for (const key of Object.keys(fields)) {
    if (key === NULL_KEY || key === ESCAPE_KEY) needsEscape = true;
    out[key] = encodeSnapshotValue(fields[key]);
  }
  return needsEscape ? { [ESCAPE_KEY]: out } : out;
}

function decodeSnapshotValue(value: unknown): unknown {
  if (
    value === undefined ||
    value === null ||
    typeof value !== 'object' ||
    value instanceof Float64Array ||
    value instanceof Uint32Array ||
    value instanceof Uint8Array
  )
    return value;
  if (Array.isArray(value)) return value.map(decodeSnapshotValue);
  if (value instanceof Map) {
    const out = new Map<unknown, unknown>();
    for (const [k, v] of value) out.set(decodeSnapshotValue(k), decodeSnapshotValue(v));
    return out;
  }
  const fields = value as Record<string, unknown>;
  const keys = Object.keys(fields);
  if (keys.length === 1 && keys[0] === NULL_KEY && fields[NULL_KEY] === true) return null;
  if (keys.length === 1 && keys[0] === ESCAPE_KEY && typeof fields[ESCAPE_KEY] === 'object') {
    const inner = fields[ESCAPE_KEY] as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(inner)) out[key] = decodeSnapshotValue(inner[key]);
    return out;
  }
  const out: Record<string, unknown> = {};
  for (const key of keys) out[key] = decodeSnapshotValue(fields[key]);
  return out;
}

function filterMap<H extends number>(
  map: Map<H, unknown> | undefined
): Map<H, unknown> | undefined {
  if (!map?.size) return undefined;
  let out: Map<H, unknown> | undefined;
  const entries = [...map.entries()].sort((a, b) => a[0] - b[0]);
  for (const [k, v] of entries) {
    if (isSnapshotable(v)) (out ??= new Map()).set(k, encodeSnapshotValue(v));
  }
  return out;
}

function decodeMap<H>(map: Map<H, unknown> | undefined): Map<H, unknown> | undefined {
  if (!map?.size) return undefined;
  const out = new Map<H, unknown>();
  for (const [k, v] of map) out.set(k, decodeSnapshotValue(v));
  return out;
}

/** Extract only the snapshotable subset of live `userData` for `snapshot`. */
export function snapshotUserData(world: World): WorldUserData | undefined {
  pruneUserData(world);
  const entry = STORE.get(world);
  if (!entry) return undefined;
  const bodies = filterMap(entry.bodies);
  const colliders = filterMap(entry.colliders);
  const joints = filterMap(entry.joints);
  if (!bodies && !colliders && !joints) return undefined;
  return {
    ...(bodies && { bodies }),
    ...(colliders && { colliders }),
    ...(joints && { joints }),
  };
}

/** Record provenance of a snapshot buffer so same-world rollbacks and structuredClone commits keep live host references. */
export function recordSnapshotMeta(world: World, bytes: ArrayBuffer): void {
  if (!KNOWN_WORLDS.has(world) && !STORE.has(world)) {
    SNAPSHOT_META.set(bytes, { fromClone: true });
  } else {
    SNAPSHOT_META.set(bytes, { source: world, live: captureLiveUserData(world) });
  }
}

/** Replace or reconcile `world`'s host `userData` after `restore(world, data)` has populated `world`'s handles. */
export function applySnapshotUserData(
  world: World,
  data: ArrayBuffer | Uint8Array,
  savedUserData: WorldUserData | undefined
): void {
  const meta =
    SNAPSHOT_META.get(data) ??
    (data instanceof Uint8Array ? SNAPSHOT_META.get(data.buffer) : undefined);
  if (meta?.fromClone) {
    pruneUserData(world);
    return;
  }
  if (meta && meta.source === world) {
    reattachLiveUserData(world, meta.live);
    pruneUserData(world);
    return;
  }
  restoreUserData(world, savedUserData);
  pruneUserData(world);
}

/** Replace `world`'s host `userData` from a decoded snapshot payload. */
export function restoreUserData(world: World, data: WorldUserData | undefined): void {
  if (!data || (!data.bodies?.size && !data.colliders?.size && !data.joints?.size)) {
    STORE.delete(world);
    return;
  }
  const next: WorldUserData = {};
  const bodies = decodeMap(data.bodies);
  const colliders = decodeMap(data.colliders);
  const joints = decodeMap(data.joints);
  if (bodies) next.bodies = bodies;
  if (colliders) next.colliders = colliders;
  if (joints) next.joints = joints;
  STORE.set(world, next);
}

/** Shallow-copy the live host `userData` maps so rollback restores non-serializable references. */
export function captureLiveUserData(world: World): WorldUserData | undefined {
  const entry = STORE.get(world);
  if (!entry) return undefined;
  return {
    ...(entry.bodies && { bodies: new Map(entry.bodies) }),
    ...(entry.colliders && { colliders: new Map(entry.colliders) }),
    ...(entry.joints && { joints: new Map(entry.joints) }),
  };
}

/** Re-attach previously captured live `userData` onto `world`. */
export function reattachLiveUserData(world: World, saved: WorldUserData | undefined): void {
  if (!saved || (!saved.bodies?.size && !saved.colliders?.size && !saved.joints?.size)) {
    STORE.delete(world);
    return;
  }
  const next: WorldUserData = {};
  if (saved.bodies?.size) next.bodies = new Map(saved.bodies);
  if (saved.colliders?.size) next.colliders = new Map(saved.colliders);
  if (saved.joints?.size) next.joints = new Map(saved.joints);
  STORE.set(world, next);
}
