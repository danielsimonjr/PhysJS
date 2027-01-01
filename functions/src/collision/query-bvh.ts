/**
 * Lazy, incrementally synchronized DynamicTree BVH for live scene queries.
 * Lives outside the World snapshot in a WeakMap so snapshots, checksums, and
 * broadphase step determinism remain completely unchanged.
 */
import {
  BODY_TYPES,
  COLLISION_DEFAULTS,
  type Aabb,
  type BodyHandle,
  type ColliderHandle,
  type ColliderRecord,
  type InteractionGroups,
  type World,
} from '@danielsimonjr/physjs-core';
import { activeCollider, slotOf } from '../world/handles';
import { colliderAabb, treeMask } from './broadphase';
import { createDynamicTree, type DynamicTree } from './dynamic-tree';
import { isHalfSpace } from './half-space';

const QUERY_TREE_PADDING = 0.05;

interface QueryBvhState {
  bodiesRef: World['bodies'];
  collidersRef: World['colliders'];
  syncedSteps: number;
  syncedTime: number;
  readonly tree: DynamicTree<ColliderHandle>;
  readonly planes: Set<ColliderHandle>;
  readonly raySegments: Set<ColliderHandle>;
  readonly byBody: Map<BodyHandle, Set<ColliderHandle>>;
  readonly ownerByCollider: Map<ColliderHandle, BodyHandle>;
  readonly records: Map<ColliderHandle, ColliderRecord>;
  readonly movingBodies: Set<BodyHandle>;
  readonly bodyPoses: Map<BodyHandle, Float64Array>;
  readonly dirtyColliders: Set<ColliderHandle>;
  readonly dirtyBodies: Set<BodyHandle>;
  planesSorted: readonly ColliderHandle[] | undefined;
}

export interface LiveQueryBvh {
  readonly tree: DynamicTree<ColliderHandle>;
  readonly planes: readonly ColliderHandle[];
  readonly raySegments: ReadonlySet<ColliderHandle>;
  readonly byBody: ReadonlyMap<BodyHandle, ReadonlySet<ColliderHandle>>;
}

const bvhByWorld = new WeakMap<World, QueryBvhState>();
const preFilteredScenes = new WeakSet<World>();

/** Mark a transient pre-filtered QueryIndex scene so live queries skip BVH indexing. */
export function markPreFilteredScene(world: World): World {
  preFilteredScenes.add(world);
  return world;
}

/** Minimum collider count before allocating/maintaining the live query BVH. */
const BVH_MIN_COLLIDERS = 8;

/** True when `world` is a transient pre-filtered scene created by `QueryIndex`. */
export function isPreFilteredScene(world: World): boolean {
  return preFilteredScenes.has(world);
}

/** True when direct linear scanning is cheaper than (or required over) the live BVH. */
export function useLinearQuery(world: World): boolean {
  return preFilteredScenes.has(world) || world.colliders.byHandle.size < BVH_MIN_COLLIDERS;
}

/** Notify the live query BVH (if already built) that a body's pose, type, or enabled flag changed. */
export function markQueryBodyDirty(world: World, body: BodyHandle): void {
  const state = bvhByWorld.get(world);
  if (state) state.dirtyBodies.add(body);
}

/** Notify the live query BVH (if already built) that a collider was added, edited, or removed. */
export function markQueryColliderDirty(world: World, handle: ColliderHandle): void {
  const state = bvhByWorld.get(world);
  if (state) state.dirtyColliders.add(handle);
}

/** Discard any cached query BVH for `world` (e.g. after `restore()`). */
export function resetQueryBvh(world: World): void {
  bvhByWorld.delete(world);
}

/** Current height of the world's live query BVH, or 0 if uninitialized or empty. */
export function queryBvhHeight(world: World): number {
  const state = bvhByWorld.get(world);
  return state ? state.tree.stats().height : 0;
}

/** True when every component of `box` is finite (DynamicTree rejects non-finite extents). */
export function isFiniteAabb(box: Aabb): boolean {
  return (
    Number.isFinite(box.min[0]) &&
    Number.isFinite(box.min[1]) &&
    Number.isFinite(box.min[2]) &&
    Number.isFinite(box.max[0]) &&
    Number.isFinite(box.max[1]) &&
    Number.isFinite(box.max[2])
  );
}

/** Conservative uint32 mask for DynamicTree pruning from a QueryFilter's `groups`. */
export function queryTreeMask(filter?: { readonly groups?: InteractionGroups }): number {
  return treeMask(filter?.groups, 'filter') ?? 0xffffffff;
}

function isMovingBody(world: World, body: BodyHandle): number {
  const slot = slotOf(world.bodies, body);
  if (slot < 0) return -1;
  return BODY_TYPES[world.bodies.typeIndex[slot]!]!.name === 'static' ? -1 : slot;
}

function snapshotPose(world: World, slot: number): Float64Array {
  const { position, rotation } = world.bodies.fields;
  const p = new Float64Array(7);
  p[0] = position[slot * 3]!;
  p[1] = position[slot * 3 + 1]!;
  p[2] = position[slot * 3 + 2]!;
  p[3] = rotation[slot * 4]!;
  p[4] = rotation[slot * 4 + 1]!;
  p[5] = rotation[slot * 4 + 2]!;
  p[6] = rotation[slot * 4 + 3]!;
  return p;
}

function poseChanged(world: World, slot: number, saved: Float64Array): boolean {
  const { position, rotation } = world.bodies.fields;
  const p0 = position[slot * 3]!;
  const p1 = position[slot * 3 + 1]!;
  const p2 = position[slot * 3 + 2]!;
  const r0 = rotation[slot * 4]!;
  const r1 = rotation[slot * 4 + 1]!;
  const r2 = rotation[slot * 4 + 2]!;
  const r3 = rotation[slot * 4 + 3]!;
  if (
    saved[0] === p0 &&
    saved[1] === p1 &&
    saved[2] === p2 &&
    saved[3] === r0 &&
    saved[4] === r1 &&
    saved[5] === r2 &&
    saved[6] === r3
  )
    return false;
  saved[0] = p0;
  saved[1] = p1;
  saved[2] = p2;
  saved[3] = r0;
  saved[4] = r1;
  saved[5] = r2;
  saved[6] = r3;
  return true;
}

function trackBodyMembership(state: QueryBvhState, world: World, body: BodyHandle): void {
  const set = state.byBody.get(body);
  if (!set || set.size === 0) {
    state.movingBodies.delete(body);
    state.bodyPoses.delete(body);
    return;
  }
  const slot = isMovingBody(world, body);
  if (slot >= 0) {
    state.movingBodies.add(body);
    if (!state.bodyPoses.has(body)) state.bodyPoses.set(body, snapshotPose(world, slot));
  } else {
    state.movingBodies.delete(body);
    state.bodyPoses.delete(body);
  }
}

function indexCollider(
  state: QueryBvhState,
  world: World,
  handle: ColliderHandle,
  c: ColliderRecord
): void {
  let set = state.byBody.get(c.body);
  if (!set) {
    set = new Set();
    state.byBody.set(c.body, set);
  }
  set.add(handle);
  state.ownerByCollider.set(handle, c.body);
  state.records.set(handle, c);
  trackBodyMembership(state, world, c.body);
  if (!activeCollider(world, c)) {
    state.raySegments.delete(handle);
    state.tree.remove(handle);
    if (state.planes.delete(handle)) state.planesSorted = undefined;
    return;
  }
  if (c.shape.type === 'segment') state.raySegments.add(handle);
  else state.raySegments.delete(handle);
  if (isHalfSpace(c.shape)) {
    state.tree.remove(handle);
    if (!state.planes.has(handle)) {
      state.planes.add(handle);
      state.planesSorted = undefined;
    }
    return;
  }
  if (state.planes.delete(handle)) state.planesSorted = undefined;
  state.tree.upsert(
    handle,
    colliderAabb(world, c, c.shape.type === 'segment' ? COLLISION_DEFAULTS.tolerance : 0),
    treeMask(c.collisionGroups, 'membership') ?? 0xffffffff
  );
}

function buildState(world: World): QueryBvhState {
  const state: QueryBvhState = {
    bodiesRef: world.bodies,
    collidersRef: world.colliders,
    syncedSteps: world.steps,
    syncedTime: world.time,
    tree: createDynamicTree<ColliderHandle>(QUERY_TREE_PADDING),
    planes: new Set(),
    raySegments: new Set(),
    byBody: new Map(),
    ownerByCollider: new Map(),
    records: new Map(),
    movingBodies: new Set(),
    bodyPoses: new Map(),
    dirtyColliders: new Set(),
    dirtyBodies: new Set(),
    planesSorted: undefined,
  };
  for (const [handle, c] of world.colliders.byHandle) indexCollider(state, world, handle, c);
  if (state.tree.size > 2) state.tree.rebuild();
  bvhByWorld.set(world, state);
  return state;
}

/** Merge two ascending handle arrays without duplicates (tree handles and half-space planes are disjoint). */
export function mergeSortedHandles(
  a: readonly ColliderHandle[],
  b: readonly ColliderHandle[]
): readonly ColliderHandle[] {
  if (b.length === 0) return a;
  if (a.length === 0) return b;
  const out: ColliderHandle[] = new Array(a.length + b.length);
  let i = 0;
  let j = 0;
  let k = 0;
  while (i < a.length && j < b.length) {
    out[k++] = a[i]! < b[j]! ? a[i++]! : b[j++]!;
  }
  while (i < a.length) out[k++] = a[i++]!;
  while (j < b.length) out[k++] = b[j++]!;
  return out;
}

/** Ensure the live query BVH is synchronized with `world` and return it. */
export function syncQueryBvh(world: World): LiveQueryBvh {
  let state = bvhByWorld.get(world);
  if (!state || state.bodiesRef !== world.bodies || state.collidersRef !== world.colliders) {
    state = buildState(world);
  } else {
    if (state.syncedSteps !== world.steps || state.syncedTime !== world.time) {
      for (const body of state.movingBodies) {
        const slot = slotOf(world.bodies, body);
        if (slot < 0) {
          state.dirtyBodies.add(body);
          continue;
        }
        const saved = state.bodyPoses.get(body);
        if (!saved || poseChanged(world, slot, saved)) state.dirtyBodies.add(body);
      }
      state.syncedSteps = world.steps;
      state.syncedTime = world.time;
    }

    if (state.dirtyBodies.size > 0) {
      for (const body of state.dirtyBodies) {
        const owned = state.byBody.get(body);
        if (owned) {
          for (const h of owned) state.dirtyColliders.add(h);
        }
        const slot = isMovingBody(world, body);
        if (slot >= 0 && owned && owned.size > 0) {
          state.movingBodies.add(body);
          state.bodyPoses.set(body, snapshotPose(world, slot));
        } else {
          state.movingBodies.delete(body);
          state.bodyPoses.delete(body);
        }
      }
      state.dirtyBodies.clear();
    }

    // Direct record replacements, including Box3D replay filter writes, do not mark the BVH dirty.
    for (const [handle, c] of world.colliders.byHandle) {
      if (state.records.get(handle) !== c) state.dirtyColliders.add(handle);
    }
    for (const handle of state.records.keys()) {
      if (!world.colliders.byHandle.has(handle)) state.dirtyColliders.add(handle);
    }

    if (state.dirtyColliders.size > 0) {
      for (const handle of state.dirtyColliders) {
        const c = world.colliders.byHandle.get(handle);
        const prevBody = state.ownerByCollider.get(handle);
        if (!c) {
          state.raySegments.delete(handle);
          state.tree.remove(handle);
          if (state.planes.delete(handle)) state.planesSorted = undefined;
          state.records.delete(handle);
          if (prevBody !== undefined) {
            state.ownerByCollider.delete(handle);
            const set = state.byBody.get(prevBody);
            if (set) {
              set.delete(handle);
              if (set.size === 0) {
                state.byBody.delete(prevBody);
                state.movingBodies.delete(prevBody);
                state.bodyPoses.delete(prevBody);
              }
            }
          }
          continue;
        }
        if (prevBody !== undefined && prevBody !== c.body) {
          const oldSet = state.byBody.get(prevBody);
          if (oldSet) {
            oldSet.delete(handle);
            if (oldSet.size === 0) {
              state.byBody.delete(prevBody);
              state.movingBodies.delete(prevBody);
              state.bodyPoses.delete(prevBody);
            }
          }
        }
        indexCollider(state, world, handle, c);
      }
      state.dirtyColliders.clear();
    }
  }

  if (!state.planesSorted) {
    state.planesSorted = state.planes.size > 0 ? [...state.planes].sort((a, b) => a - b) : [];
  }
  return {
    tree: state.tree,
    planes: state.planesSorted,
    raySegments: state.raySegments,
    byBody: state.byBody,
  };
}
