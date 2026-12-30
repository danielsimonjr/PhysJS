/** Body-type pair masks are independent of the two-way group filters. */
import {
  ActiveCollisionTypes,
  ActiveEvents,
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
