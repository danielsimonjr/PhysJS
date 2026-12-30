import type { BodyHandle } from '@danielsimonjr/physjs-core';
import { hasBody, removeBody } from '../world/bodies';
import type { SoftCluster } from './soft-cluster';
import type { SoftBody } from './soft-body';

export const records = new WeakMap<SoftBody, Map<SoftCluster, BodyHandle>>();
export const borrowed = new WeakSet<SoftCluster>();
/** The world handle for attaching ordinary colliders and joints, if present. */
export function getSoftClusterProxy(cluster: SoftCluster) {
  const h = records.get(cluster.body)?.get(cluster);
  return h !== undefined && hasBody(cluster.body.world, h) ? h : undefined;
}

/** Remove an owned handle with all attachments. Named scenario instances stay in the world. */
export function removeSoftClusterProxy(cluster: SoftCluster) {
  const entries = records.get(cluster.body);
  const h = entries?.get(cluster);
  if (h === undefined) return false;
  entries!.delete(cluster);
  if (!borrowed.delete(cluster) && hasBody(cluster.body.world, h))
    removeBody(cluster.body.world, h);
  return true;
}

export function removeSoftProxies(body: SoftBody) {
  const entries = records.get(body);
  if (entries) for (const cluster of entries.keys()) removeSoftClusterProxy(cluster);
  records.delete(body);
}
