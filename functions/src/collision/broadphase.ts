/**
 * Broadphase with sweep-and-prune or a dynamic AABB tree. In the sweep, colliders are
 * sorted by their lower bound on the axis where their centres spread most;
 * the order is kept in `world.broadphase`, so the insertion sort of the next
 * call starts nearly sorted. Pairs whose boxes overlap on all three axes are
 * reported, except pairs on one body, non-sensor pairs with no dynamic body and pairs
 * linked by a joint without `collideConnected`.
 */

import {
  ActiveCollisionTypes,
  BODY_TYPES,
  type Aabb,
  type CachedManifold,
  type ContactManifold,
  type ColliderHandle,
  type BodyHandle,
  type ColliderRecord,
  type InteractionGroups,
  type World,
} from '@danielsimonjr/physjs-core';
import { createDynamicTree, aabbOverlap, type DynamicTree } from './dynamic-tree';
import { FULL_MASK, groupsEqual } from './group-masks';
import { acceptsBodyTypes } from './interaction';
import { jointExcludes } from '../joints/joints';
import { requireSlot, activeCollider } from '../world/handles';
import { halfSpaceBounds, isHalfSpace, planeAt, touchesPlane } from './half-space';
import { contactPadding } from './skin';
import { trackPair } from './pocket';
import { kernelOf } from './shape-kernels';
import { dot, neg } from './vector';
import { colliderPose, type Pose } from './pose';

export { aabbOverlap, groupsEqual };

/** Fold a 32-bit or 64-bit mask into a DynamicTree uint32 bitmask, setting bit 31
 * whenever `groupIndex > 0` so positive-group pairs are never pruned by the BVH. */
export function treeMask(
  g: InteractionGroups | undefined,
  field: 'membership' | 'filter'
): number | undefined {
  if (!g) return undefined;
  const raw = g[field];
  const folded = typeof raw === 'bigint' ? Number((raw | (raw >> 32n)) & 0xffffffffn) : raw;
  return ((g.groupIndex ?? 0) > 0 ? folded | 0x80000000 : folded) >>> 0;
}

/** Two-way mask and signed-group test used by collision detection, the solver and scene queries. */
export function groupsMatch(a?: InteractionGroups, b?: InteractionGroups): boolean {
  const gA = a?.groupIndex ?? 0;
  const gB = b?.groupIndex ?? 0;
  if (gA !== 0 && gA === gB) return gA > 0;
  if (
    typeof a?.membership !== 'bigint' &&
    typeof a?.filter !== 'bigint' &&
    typeof b?.membership !== 'bigint' &&
    typeof b?.filter !== 'bigint'
  ) {
    return (
      (((a?.membership as number | undefined) ?? 0xffffffff) &
        ((b?.filter as number | undefined) ?? 0xffffffff)) !==
        0 &&
      (((b?.membership as number | undefined) ?? 0xffffffff) &
        ((a?.filter as number | undefined) ?? 0xffffffff)) !==
        0
    );
  }
  const mA = a ? BigInt(a.membership) : FULL_MASK;
  const fA = a ? BigInt(a.filter) : FULL_MASK;
  const mB = b ? BigInt(b.membership) : FULL_MASK;
  const fB = b ? BigInt(b.filter) : FULL_MASK;
  return (mA & fB) !== 0n && (mB & fA) !== 0n;
}

/** The world bounding box of `shape`'s local box with half sizes `half` at `pose`, grown by `margin`. */
export function poseAabb(pose: Pose, half: readonly number[], margin: number): Aabb {
  // Each world half size is the local half sizes through |R|.
  const extent = pose.matrix.map(
    (row) => row.reduce((s, r, k) => s + Math.abs(r) * half[k]!, 0) + margin
  );
  const at = (sign: number) =>
    pose.position.map((p, k) => p + sign * extent[k]!) as unknown as [number, number, number];
  return { min: at(-1), max: at(1) };
}

/** The world bounding box of a collider, grown by `margin`. */
export function colliderAabb(world: World, collider: ColliderRecord, margin = 0): Aabb {
  const pose = colliderPose(world, collider);
  const shape = collider.shape;
  if (isHalfSpace(shape)) return halfSpaceBounds(shape, pose, margin);
  if (shape.type === 'triangle' || shape.type === 'segment') {
    // A triangle or 3-D segment's centroid rarely bisects its AABB. Project its
    // vertices directly to avoid enlarging a mesh or off-origin segment.
    const min: [number, number, number] = [0, 0, 0],
      max: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const axis = pose.matrix[i]!;
      let lo = Infinity,
        hi = -Infinity;
      for (const p of shape.vertices) {
        const x = axis[0]! * p[0]! + axis[1]! * p[1]! + axis[2]! * p[2]!;
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
      min[i] = pose.position[i]! + lo - margin;
      max[i] = pose.position[i]! + hi + margin;
    }
    return { min, max };
  }
  const kernel = kernelOf(shape);
  if ('borderRadius' in shape) {
    // Project the core onto each world axis before growing by the isotropic
    // radius. Rotating the expanded local box would overestimate the border.
    const at = (sign: number) =>
      pose.matrix.map((axis, i) => {
        const support = kernel.support(shape, sign > 0 ? axis : neg(axis));
        return pose.position[i]! + dot(axis, support) + sign * (shape.borderRadius + margin);
      }) as [number, number, number];
    return { min: at(-1), max: at(1) };
  }
  return poseAabb(pose, kernel.halfExtents(shape), margin);
}

/** Contact candidates include the physical skin. Keep public query bounds geometric. */
export function contactAabb(world: World, c: ColliderRecord, margin = 0, predict = false) {
  const range =
    predict && !c.sensor ? (world.solver.bodyOptions?.get(c.body)?.softCcdPrediction ?? 0) : 0;
  return colliderAabb(world, c, Math.max(range, margin) + contactPadding(c));
}

/**
 * Union world bounding box of all enabled colliders attached to `body`, grown by `margin`.
 * Returns `undefined` when the body has no enabled colliders. Side-effect free; inspects
 * disabled bodies while skipping disabled colliders.
 */
export function getBodyAabb(world: World, body: BodyHandle, margin = 0): Aabb | undefined {
  requireSlot(world.bodies, body);
  if (!Number.isFinite(margin) || margin < 0)
    throw new RangeError('margin must be a finite non-negative number');
  let min0 = Infinity,
    min1 = Infinity,
    min2 = Infinity;
  let max0 = -Infinity,
    max1 = -Infinity,
    max2 = -Infinity;
  let found = false;
  for (const c of world.colliders.byHandle.values()) {
    if (c.body !== body || c.enabled === false) continue;
    const box = colliderAabb(world, c, margin);
    if (!found) {
      min0 = box.min[0];
      min1 = box.min[1];
      min2 = box.min[2];
      max0 = box.max[0];
      max1 = box.max[1];
      max2 = box.max[2];
      found = true;
    } else {
      min0 = Math.min(min0, box.min[0]);
      min1 = Math.min(min1, box.min[1]);
      min2 = Math.min(min2, box.min[2]);
      max0 = Math.max(max0, box.max[0]);
      max1 = Math.max(max1, box.max[1]);
      max2 = Math.max(max2, box.max[2]);
    }
  }
  return found ? { min: [min0, min1, min2], max: [max0, max1, max2] } : undefined;
}

/** The axis along which the box centres spread most. */
function sweepAxis(boxes: readonly Aabb[]): number {
  const spread = [0, 1, 2].map((k) => {
    const centres = boxes.map((b) => (b.min[k]! + b.max[k]!) / 2);
    const mean = centres.reduce((s, c) => s + c, 0) / Math.max(1, centres.length);
    return centres.reduce((s, c) => s + (c - mean) ** 2, 0);
  });
  return spread.indexOf(Math.max(...spread));
}

/**
 * Candidate collider pairs, each `[lower handle, higher handle]`, sorted.
 * Boxes are grown by `margin` so pairs within the contact margin are found.
 */
export function sweepAndPrune(
  world: World,
  margin: number,
  extra?: ReadonlySet<BodyHandle>,
  predict = false,
  held?: RetainedPairs
): [ColliderHandle, ColliderHandle][] {
  const { byHandle } = world.colliders;
  const known = new Set(world.broadphase.order);
  const planes: ColliderHandle[] = [];
  const order = [
    ...world.broadphase.order.filter((h) => byHandle.has(h)),
    ...[...byHandle.keys()].filter((h) => !known.has(h)).sort((a, b) => a - b),
  ].filter((h) => {
    const c = byHandle.get(h)!;
    if (!activeCollider(world, c)) return false;
    if (!isHalfSpace(c.shape)) return true;
    planes.push(h);
    return false;
  });
  const boxes = new Map(
    order.map((h) => [h, contactAabb(world, byHandle.get(h)!, margin, predict)])
  );
  const axis = sweepAxis([...boxes.values()]);
  const low = (h: ColliderHandle) => boxes.get(h)!.min[axis]!;
  // Insertion sort: linear on the nearly sorted order of the last call.
  for (let i = 1; i < order.length; i++) {
    const h = order[i]!;
    let j = i - 1;
    for (; j >= 0 && low(order[j]!) > low(h); j--) order[j + 1] = order[j]!;
    order[j + 1] = h;
  }
  world.broadphase.order = order;

  const pairs: [ColliderHandle, ColliderHandle][] = [];
  let active: ColliderHandle[] = [];
  for (const h of order) {
    const box = boxes.get(h)!;
    active = active.filter((a) => boxes.get(a)!.max[axis]! >= box.min[axis]!);
    for (const a of active) {
      if (
        aabbOverlap(boxes.get(a)!, box) &&
        eligiblePair(world, byHandle.get(a)!, byHandle.get(h)!, extra, held?.policy(a, h))
      )
        pairs.push(a < h ? [a, h] : [h, a]);
    }
    active.push(h);
  }
  appendPlanePairs(world, planes, boxes, pairs, margin, extra);
  return pairs.sort(compare);
}

export interface RetainedPairs {
  /** Optional ordered replay of solved contacts beyond the ordinary margin. */
  readonly separation?: {
    enabled(a: ColliderHandle, b: ColliderHandle): boolean | undefined;
    update(contacts: ContactManifold[], next: Map<string, CachedManifold>): number;
  };
  /** A resident pair may outlive a nonregenerating Box3D mask edit. */
  unmasked?(h: ColliderHandle): boolean;
  policy(a: ColliderHandle, b: ColliderHandle): boolean | 'resident' | undefined;
  allocation(): NonNullable<NonNullable<World['solver']['box3D']>['allocated']>;
}
type Pair = [ColliderHandle, ColliderHandle];
const compare = (p: Pair, q: Pair) => p[0] - q[0] || p[1] - q[1];
/** Reduced-coordinate links have prescribed collision proxies and a separate
 * finite-mass velocity solve. Include these links without changing body types. */
function initiator(world: World, c: ColliderRecord, extra?: ReadonlySet<BodyHandle>) {
  const slot = requireSlot(world.bodies, c.body);
  return !!c.sensor || !!extra?.has(c.body) || BODY_TYPES[world.bodies.typeIndex[slot]!]!.dynamic;
}
/** Check whether two colliders qualify for a broadphase pair. */
export function eligiblePair(
  world: World,
  a: ColliderRecord,
  b: ColliderRecord,
  extra?: ReadonlySet<BodyHandle>,
  policy?: boolean | 'resident'
) {
  return (
    a.body !== b.body &&
    (policy === 'resident' || groupsMatch(a.collisionGroups, b.collisionGroups)) &&
    trackPair(a, b) !== 'skip' &&
    (a.activeCollisionTypes !== undefined || b.activeCollisionTypes !== undefined
      ? acceptsBodyTypes(world, a, b)
      : initiator(world, a, extra) || initiator(world, b, extra)) &&
    (policy === 'resident' || (policy ?? !jointExcludes(world, a.body, b.body)))
  );
}

// Keep infinite extents out of sweep centroids and dynamic-tree cost estimates.
// Test each finite partner's most negative AABB corner against the plane.
function appendPlanePairs(
  world: World,
  planes: ColliderHandle[],
  boxes: ReadonlyMap<ColliderHandle, Aabb>,
  pairs: Pair[],
  margin: number,
  extra?: ReadonlySet<BodyHandle>
) {
  const { byHandle } = world.colliders;
  for (const h of planes) {
    const a = byHandle.get(h)!;
    if (!isHalfSpace(a.shape)) continue;
    const plane = planeAt(a.shape, colliderPose(world, a));
    for (const [other, b] of byHandle) {
      if (!activeCollider(world, b) || isHalfSpace(b.shape) || !eligiblePair(world, a, b, extra))
        continue;
      const box = boxes.get(other) ?? contactAabb(world, b, margin);
      if (touchesPlane(plane, box, margin + contactPadding(a)))
        pairs.push(other < h ? [other, h] : [h, other]);
    }
  }
}

// This derived cache is always synchronized before use, even after a restore.
// Balancing decisions and proxy padding never enter a snapshot or pair ordering.
const caches = new WeakMap<
  World,
  { tree: DynamicTree<ColliderHandle>; ids: Set<ColliderHandle> }
>();
/** Discard the derived broadphase. Rebuild from the live colliders on its next use. */
export function resetBroadphaseTree(world: World): void {
  caches.delete(world);
}

/** Current height of the world's derived dynamic broadphase tree, or 0 if uninitialized or empty. */
export function broadphaseTreeHeight(world: World): number {
  const cache = caches.get(world);
  return cache ? cache.tree.stats().height : 0;
}

/** Collect potential contact pairs from the broad-phase tree. */
export function treePairs(
  world: World,
  margin: number,
  extra?: ReadonlySet<BodyHandle>,
  predict = false,
  held?: RetainedPairs
): Pair[] {
  const { byHandle } = world.colliders;
  let cache = caches.get(world);
  if (!cache) {
    cache = { tree: createDynamicTree<ColliderHandle>(0.05), ids: new Set() };
    caches.set(world, cache);
  }
  const { tree, ids } = cache;
  for (const h of ids) {
    const c = byHandle.get(h);
    if (!c || !activeCollider(world, c) || isHalfSpace(c.shape)) {
      tree.remove(h);
      ids.delete(h);
    }
  }
  const active = new Map<ColliderHandle, Aabb>();
  const planes: ColliderHandle[] = [];
  for (const [h, c] of byHandle) {
    if (!activeCollider(world, c)) continue;
    if (isHalfSpace(c.shape)) {
      planes.push(h);
      continue;
    }
    const box = contactAabb(world, c, margin, predict);
    tree.upsert(
      h,
      box,
      held?.unmasked?.(h) ? undefined : treeMask(c.collisionGroups, 'membership')
    );
    ids.add(h);
    // A fixed or kinematic collider may request a pair with another
    // prescribed body. Its partner need not request the same pair.
    if (initiator(world, c, extra) || (c.activeCollisionTypes ?? 0) & ~ActiveCollisionTypes.DEFAULT)
      active.set(h, box);
  }
  const result: Pair[] = [];
  for (const [h, box] of active) {
    const a = byHandle.get(h)!;
    for (const other of tree.query(
      box,
      held?.unmasked?.(h) ? undefined : treeMask(a.collisionGroups, 'filter')
    )) {
      if (other === h || (other < h && active.has(other))) continue;
      if (eligiblePair(world, a, byHandle.get(other)!, extra, held?.policy(h, other)))
        result.push(other < h ? [other, h] : [h, other]);
    }
  }
  appendPlanePairs(world, planes, active, result, margin, extra);
  return result.sort(compare);
}
