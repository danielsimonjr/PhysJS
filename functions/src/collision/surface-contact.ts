import type { ColliderRecord } from '@danielsimonjr/physjs-core';
import { acceptChainContact } from './chain';
import type { Proximity } from './narrowphase';
import { directionToLocal, pointToLocal } from './pose';
import type { Proxy } from './proxy';
import { neg } from './vector';

/** Reject a separating axis that uses a face covered by another occupied
 * cell. A diagonal edge normal counts as using both adjacent faces. */
export function acceptSurfaceContact(
  c: ColliderRecord,
  proxy: Proxy,
  near: Proximity,
  isA: boolean,
  other?: ColliderRecord
): boolean {
  if (c.oneSided) return acceptChainContact(c, proxy, near, isA);
  if (!c.voxel?.hidden.length || c.sensor || other?.sensor) return true;
  const pose = proxy.pose!;
  const witness = isA ? near.pointA : near.pointB;
  const p = pointToLocal(pose, witness);
  const n = directionToLocal(pose, isA ? near.normal : neg(near.normal));
  const tol = 64 * Number.EPSILON * Math.max(1, ...witness.map(Math.abs), ...p.map(Math.abs));
  for (const [axis, sign, lo, hi] of c.voxel.hidden) {
    if (sign * n[axis]! <= 1e-9) continue;
    if (lo.every((x, k) => p[k]! >= x - tol && p[k]! <= hi[k]! + tol)) return false;
  }
  return true;
}
