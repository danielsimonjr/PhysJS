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

function filterMap<H>(map: Map<H, unknown> | undefined): Map<H, unknown> | undefined {
  if (!map?.size) return undefined;
  let out: Map<H, unknown> | undefined;
  for (const [k, v] of map) {
    if (isSnapshotable(v)) (out ??= new Map()).set(k, v);
  }
  return out;
}

/** Extract only the snapshotable subset of live `userData` for `snapshot`/`checksum`. */
export function snapshotUserData(world: World): WorldUserData | undefined {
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

/** Replace `world`'s host `userData` from a decoded snapshot payload. */
export function restoreUserData(world: World, data: WorldUserData | undefined): void {
  if (!data || (!data.bodies?.size && !data.colliders?.size && !data.joints?.size)) {
    STORE.delete(world);
    return;
  }
  const next: WorldUserData = {};
  if (data.bodies?.size) next.bodies = new Map(data.bodies);
  if (data.colliders?.size) next.colliders = new Map(data.colliders);
  if (data.joints?.size) next.joints = new Map(data.joints);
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
  restoreUserData(world, saved);
}
