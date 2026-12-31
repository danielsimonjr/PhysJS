/** Equality of interaction groups. Imports only types, so any collision module can use it. */
import type { GroupMask, InteractionGroups } from '@danielsimonjr/physjs-core';

/** Value of an omitted membership or filter mask. */
export const FULL_MASK = 0xffffffffffffffffn;

const sameMask = (x: GroupMask | undefined, y: GroupMask | undefined) =>
  x === y || BigInt(x ?? FULL_MASK) === BigInt(y ?? FULL_MASK);

/** Whether two optional interaction group descriptors are functionally identical. */
export function groupsEqual(a?: InteractionGroups, b?: InteractionGroups): boolean {
  if (a === b) return true;
  if ((a?.groupIndex ?? 0) !== (b?.groupIndex ?? 0)) return false;
  return sameMask(a?.membership, b?.membership) && sameMask(a?.filter, b?.filter);
}
