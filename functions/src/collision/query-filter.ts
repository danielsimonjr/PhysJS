import {
  QueryFilterFlags,
  type BodyHandle,
  type BodyTypeName,
  type ColliderHandle,
  type ColliderRecord,
  type InteractionGroups,
  type World,
} from '@danielsimonjr/physjs-core';
import { getBodyType } from '../world/bodies';
import { activeCollider } from '../world/handles';
import { checkedMask } from './interaction';
import { groupsMatch } from './broadphase';

/** Selection rules for a spatial query. */
export interface QueryFilter {
  /** Bitwise OR of QueryFilterFlags, applied alongside the other restrictions. */
  readonly flags?: number;
  readonly excludeBody?: BodyHandle;
  readonly excludeCollider?: ColliderHandle;
  readonly excludeSensors?: boolean;
  readonly groups?: InteractionGroups;
  readonly types?: readonly BodyTypeName[];
  readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean;
}

const excludedTypes: Record<BodyTypeName, number> = {
  static: QueryFilterFlags.EXCLUDE_FIXED,
  dynamic: QueryFilterFlags.EXCLUDE_DYNAMIC,
  'kinematic-position': QueryFilterFlags.EXCLUDE_KINEMATIC,
  'kinematic-velocity': QueryFilterFlags.EXCLUDE_KINEMATIC,
};

/** Validate query filter flags up front and return the normalized bitmask. */
export function prepareFilter(filter: QueryFilter = {}): number {
  return filter.flags === undefined ? 0 : checkedMask('flags', filter.flags);
}

/** Test whether one collider passes `filter` using pre-validated `flags`. */
export function passesFilter(
  world: World,
  handle: ColliderHandle,
  c: ColliderRecord,
  filter: QueryFilter,
  flags: number,
  includeDisabled = false
): boolean {
  return !(
    (!includeDisabled && !activeCollider(world, c)) ||
    filter.excludeBody === c.body ||
    filter.excludeCollider === handle ||
    (filter.excludeSensors && c.sensor) ||
    (flags & (c.sensor ? QueryFilterFlags.EXCLUDE_SENSORS : QueryFilterFlags.EXCLUDE_SOLIDS)) !==
      0 ||
    (flags !== 0 && (flags & excludedTypes[getBodyType(world, c.body)]) !== 0) ||
    (filter.groups && !groupsMatch(filter.groups, c.collisionGroups)) ||
    (filter.types && !filter.types.includes(getBodyType(world, c.body))) ||
    (filter.predicate && !filter.predicate(handle, c))
  );
}

export function* candidates(world: World, filter: QueryFilter = {}, includeDisabled = false) {
  const flags = prepareFilter(filter);
  for (const [handle, c] of world.colliders.byHandle) {
    if (!passesFilter(world, handle, c, filter, flags, includeDisabled)) continue;
    yield [handle, c] as const;
  }
}
