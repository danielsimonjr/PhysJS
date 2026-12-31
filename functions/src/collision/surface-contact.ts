import { compoundFaces, coversWitness, type SurfaceRecord } from './compound-faces';
import { coversVoxelPatch } from './voxel-patch';
import { voxelFaces, type VoxelPoseAtImpact, type VoxelSurfaces } from './voxel-contact';
import type { ColliderRecord, World, ColliderHandle } from '@danielsimonjr/physjs-core';
import { acceptChainContact } from './chain';
import type { Proximity } from './narrowphase';
import { directionToLocal, pointToLocal } from './pose';
import type { Proxy } from './proxy';
import { neg } from './vector';

/** Get the faces of a collider for surface contact tests. */
export function contactFaces(
  world: World,
  c: ColliderRecord,
  other?: ColliderRecord,
  atImpact?: VoxelPoseAtImpact,
  selected?: ReadonlyMap<ColliderHandle, ColliderRecord>
): SurfaceRecord & VoxelSurfaces {
  if (c.fixInternalEdges && !c.sensor) return compoundFaces(world, c, selected);
  return voxelFaces(world, c, other, atImpact, selected);
}

/** Reject a separating axis that uses a face covered by another occupied
 * cell. A diagonal edge normal counts as using both adjacent faces. */
export function acceptSurfaceContact(
  c: SurfaceRecord & VoxelSurfaces,
  proxy: Proxy,
  near: Proximity,
  isA: boolean,
  other?: ColliderRecord
): boolean {
  const sensorPair = !!(other && (c.sensor || other.sensor));
  if (c.oneSided) return acceptChainContact(c, proxy, near, isA, sensorPair);
  if ((!c.voxel?.hidden.length && !c.patches && !c.voxelPatches) || c.sensor || other?.sensor)
    return true;
  const pose = proxy.pose!;
  const witness = isA ? near.pointA : near.pointB;
  const p = pointToLocal(pose, witness);
  const n = directionToLocal(pose, isA ? near.normal : neg(near.normal));
  const tol = 64 * Number.EPSILON * Math.max(1, ...witness.map(Math.abs), ...p.map(Math.abs));
  if (c.voxelPatches?.some((patch) => coversVoxelPatch(patch, p, n, tol))) return false;
  if (c.patches && coversWitness(c.patches, p, n, tol)) return false;
  for (const [axis, sign, lo, hi] of c.voxel?.hidden ?? []) {
    if (sign * n[axis]! <= 1e-9) continue;
    if (lo.every((x, k) => p[k]! >= x - tol && p[k]! <= hi[k]! + tol)) return false;
  }
  return true;
}
