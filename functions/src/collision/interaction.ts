/** Body-type pair masks are independent of the two-way group filters. */
import {
  ActiveCollisionTypes,
  ActiveEvents,
  ActiveHooks,
  SolverFlags,
  type BodyHandle,
  type ColliderHandle,
  BODY_TYPES,
  type BodyTypeName,
  type ColliderRecord,
  type World,
} from '@danielsimonjr/physjs-core';
import { requireSlot } from '../world/handles';

// Four rows by four columns. The public masks use the Rapier body encoding,
// which is independent of the order of the PhysJS body catalog.
const code: Record<BodyTypeName, number> = {
  dynamic: 0,
  static: 1,
  'kinematic-position': 2,
  'kinematic-velocity': 3,
};
const rows = BODY_TYPES.map((type) => code[type.name]);

const masks = {
  activeCollisionTypes: ActiveCollisionTypes.EVERY_PAIR,
  activeEvents: ActiveEvents.ALL,
  activeHooks: ActiveHooks.ALL,
  flags: 0x1f,
};

export function checkedMask(field: keyof typeof masks, value: number) {
  const allowed = masks[field];
  if (!Number.isInteger(value) || value < 0 || value > allowed || (value & ~allowed) !== 0)
    throw new RangeError(field + ' contains an invalid mask');
  return value;
}

/** Apply optional type masks only. Other eligibility checks still apply. */
export function acceptsBodyTypes(world: World, a: ColliderRecord, b: ColliderRecord) {
  if (a.activeCollisionTypes === undefined && b.activeCollisionTypes === undefined) return true;
  const bits =
    (a.activeCollisionTypes ?? ActiveCollisionTypes.DEFAULT) |
    (b.activeCollisionTypes ?? ActiveCollisionTypes.DEFAULT);
  const store = world.bodies;
  const i = rows[store.typeIndex[requireSlot(store, a.body)]!]!;
  const j = rows[store.typeIndex[requireSlot(store, b.body)]!]!;
  return (bits & ((1 << (4 * i + j)) | (1 << (4 * j + i)))) !== 0;
}

/** Legacy scenes queue every begin/end pair. An explicit subscription on
 * either endpoint selects opt-in transition reporting for this pair. */
export function wantsTransitions(a: ColliderRecord, b: ColliderRecord) {
  if (a.activeEvents === undefined && b.activeEvents === undefined) return true;
  return (((a.activeEvents ?? 0) | (b.activeEvents ?? 0)) & ActiveEvents.COLLISION_EVENTS) !== 0;
}

/** Only the thresholds of subscribers participate in the minimum. */
export function forceThreshold(c: ColliderRecord) {
  if (c.activeEvents === undefined) return c.contactForceThreshold ?? Infinity;
  return (c.activeEvents & ActiveEvents.CONTACT_FORCE_EVENTS) !== 0
    ? (c.contactForceThreshold ?? 0)
    : Infinity;
}

type FilterPair<T> = (
  colliderA: ColliderHandle,
  colliderB: ColliderHandle,
  bodyA: BodyHandle,
  bodyB: BodyHandle
) => T;
export interface PairHooks {
  /** For subscribed solids, return null to drop a pair, EMPTY for events only, or COMPUTE_IMPULSE to use the normal solver rules. */
  readonly filterContactPair?: FilterPair<0 | 1 | null>;
  /** For subscribed pairs involving sensors, return false to skip overlap detection. */
  readonly filterIntersectionPair?: FilterPair<boolean>;
}

/** Run on the host before recycling or dispatching work. A sensor pair
 * only invokes the intersection filter even when both bits are set. */
export function filterPair(world: World, hooks: PairHooks, ha: ColliderHandle, hb: ColliderHandle) {
  const a = world.colliders.byHandle.get(ha)!,
    b = world.colliders.byHandle.get(hb)!;
  const masks = (a.activeHooks ?? 0) | (b.activeHooks ?? 0);
  if (a.sensor || b.sensor) {
    if (masks & ActiveHooks.FILTER_INTERSECTION_PAIRS && hooks.filterIntersectionPair) {
      const keep = hooks.filterIntersectionPair(ha, hb, a.body, b.body);
      if (typeof keep !== 'boolean')
        throw new TypeError('filterIntersectionPair must return a boolean');
      if (!keep) return null;
    }
  } else if (masks & ActiveHooks.FILTER_CONTACT_PAIRS && hooks.filterContactPair) {
    const result = hooks.filterContactPair(ha, hb, a.body, b.body);
    if (result !== null && result !== SolverFlags.EMPTY && result !== SolverFlags.COMPUTE_IMPULSE)
      throw new TypeError('filterContactPair must return null or a SolverFlags value');
    return result;
  }
  return SolverFlags.COMPUTE_IMPULSE;
}
