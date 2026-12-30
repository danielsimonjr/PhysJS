/** Per-collider bit flags for rigid pair admission and event subscriptions. */
import { deepFreeze } from './freeze';

/** Rapier-compatible body-type pairs. Combine values with bitwise OR.
 * In Rapier 0.21 ALL excludes FIXED_FIXED. EVERY_PAIR includes it. */
export const ActiveCollisionTypes = deepFreeze({
  NONE: 0,
  DYNAMIC_DYNAMIC: 0x0001,
  DYNAMIC_FIXED: 0x0002,
  DYNAMIC_KINEMATIC: 0x000c,
  FIXED_FIXED: 0x0020,
  KINEMATIC_FIXED: 0x2200,
  KINEMATIC_KINEMATIC: 0xcc00,
  DEFAULT: 0x000f,
  ALL: 0xee0f,
  EVERY_PAIR: 0xee2f,
} as const);

/** Subscribe either endpoint to a pair filter before the narrowphase. */
export const ActiveHooks = deepFreeze({
  NONE: 0,
  FILTER_CONTACT_PAIRS: 1,
  FILTER_INTERSECTION_PAIRS: 2,
  ALL: 3,
} as const);

/** A zero response keeps the contact for events and omits the solver rows. */
export const SolverFlags = deepFreeze({
  EMPTY: 0,
  COMPUTE_IMPULSE: 1,
} as const);

/** Rapier-compatible event subscriptions. Either collider can request a report. */
export const ActiveEvents = deepFreeze({
  NONE: 0,
  COLLISION_EVENTS: 1,
  CONTACT_FORCE_EVENTS: 2,
  ALL: 3,
} as const);

/** Rapier-compatible exclusions for scene queries. Combine with bitwise OR. */
export const QueryFilterFlags = deepFreeze({
  NONE: 0,
  EXCLUDE_FIXED: 1,
  EXCLUDE_KINEMATIC: 2,
  EXCLUDE_DYNAMIC: 4,
  EXCLUDE_SENSORS: 8,
  EXCLUDE_SOLIDS: 16,
  ONLY_DYNAMIC: 3,
  ONLY_KINEMATIC: 5,
  ONLY_FIXED: 6,
} as const);
