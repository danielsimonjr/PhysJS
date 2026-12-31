import { compoundFaces, coversWitness, type SurfaceRecord } from './compound-faces';
import { coversVoxelPatch } from './voxel-patch';
import { voxelFaces, type VoxelPoseAtImpact, type VoxelSurfaces } from './voxel-contact';
import {
  acceptTriangleSensor,
  resolveTriangleContact,
  triangleFaces,
  type TriangleContactDecision,
  type TriangleEdgePass,
  type TriangleSurfaceRecord,
} from './triangle-edges';
import type { ColliderRecord, World, ColliderHandle } from '@danielsimonjr/physjs-core';
import { acceptChainContact } from './chain';
import type { Proximity } from './narrowphase';
import { directionToLocal, pointToLocal } from './pose';
import type { Proxy } from './proxy';
import { neg } from './vector';

/** Collider record with any derived compound, voxel or triangle surface data. */
export type ContactSurfaceRecord = SurfaceRecord & VoxelSurfaces & TriangleSurfaceRecord;

/** Get the faces of a collider for surface contact tests. Loops over many colliders share a
 * `pass` so that they check the triangle edge cache against the collider map only once. Sensor
 * pairs ignore internal edges, so a sensor on either side skips the neighbour lookup. */
export function contactFaces(
  world: World,
  c: ColliderRecord,
  other?: ColliderRecord,
  atImpact?: VoxelPoseAtImpact,
  selected?: ReadonlyMap<ColliderHandle, ColliderRecord>,
  pass?: TriangleEdgePass
): ContactSurfaceRecord {
  if (c.fixInternalEdges && !c.sensor && !other?.sensor) {
    return c.shape.type === 'triangle'
      ? triangleFaces(world, c, selected, pass)
      : compoundFaces(world, c, selected);
  }
  return voxelFaces(world, c, other, atImpact, selected);
}

/** Reject or project a contact against compound, voxel, chain or triangle surface rules.
 * Pass `otherProxy` for sensor pairs so that a one-sided triangle can test which side it is on. */
export function resolveSurfaceContact(
  c: ContactSurfaceRecord,
  proxy: Proxy,
  near: Proximity,
  isA: boolean,
  other?: ColliderRecord,
  allowProjection = false,
  otherProxy?: Proxy
): TriangleContactDecision {
  const sensorPair = !!(other && (c.sensor || other.sensor));
  if (c.oneSided && c.shape.type === 'segment2d')
    return { action: acceptChainContact(c, proxy, near, isA, sensorPair) ? 'accept' : 'reject' };
  if (c.shape.type === 'triangle' && (c.oneSided || c.triangleEdges)) {
    if (c.sensor || other?.sensor) {
      const accepted = acceptTriangleSensor(c, proxy, near, isA, otherProxy);
      return { action: accepted ? 'accept' : 'reject' };
    }
    return resolveTriangleContact(c, proxy, near, isA, allowProjection);
  }
  if ((!c.voxel?.hidden.length && !c.patches && !c.voxelPatches) || c.sensor || other?.sensor)
    return { action: 'accept' };
  const pose = proxy.pose!;
  const witness = isA ? near.pointA : near.pointB;
  const p = pointToLocal(pose, witness);
  const n = directionToLocal(pose, isA ? near.normal : neg(near.normal));
  const tol = 64 * Number.EPSILON * Math.max(1, ...witness.map(Math.abs), ...p.map(Math.abs));
  if (c.voxelPatches?.some((patch) => coversVoxelPatch(patch, p, n, tol)))
    return { action: 'reject' };
  if (c.patches && coversWitness(c.patches, p, n, tol)) return { action: 'reject' };
  for (const [axis, sign, lo, hi] of c.voxel?.hidden ?? []) {
    if (sign * n[axis]! <= 1e-9) continue;
    if (lo.every((x, k) => p[k]! >= x - tol && p[k]! <= hi[k]! + tol)) return { action: 'reject' };
  }
  return { action: 'accept' };
}

/** Reject a separating axis that uses a face covered by another occupied
 * cell. A diagonal edge normal counts as using both adjacent faces. */
export function acceptSurfaceContact(
  c: ContactSurfaceRecord,
  proxy: Proxy,
  near: Proximity,
  isA: boolean,
  other?: ColliderRecord,
  otherProxy?: Proxy
): boolean {
  return resolveSurfaceContact(c, proxy, near, isA, other, false, otherProxy).action === 'accept';
}
