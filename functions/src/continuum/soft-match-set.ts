import type { SoftBody } from './soft-body';
import type { SoftCluster } from './soft-cluster';
import type { SoftSpring } from './soft-mesh';
import { fields, scalar } from './common';

export function matchSpring(value: SoftSpring | false) {
  if (value === false) return false;
  fields('shape matching', value, ['hertz', 'dampingRatio']);
  return Object.freeze({
    hertz: scalar('hertz', value.hertz, 'nonNegative'),
    dampingRatio: scalar('dampingRatio', value.dampingRatio, 'nonNegative'),
  });
}

// Keep only participating clusters alive. Creation order, independent of
// later enable/disable edits, defines the order of overlapping solves.
const ordinal = new WeakMap<SoftCluster, number>();
const next = new WeakMap<SoftBody, number>();
const active = new WeakMap<SoftBody, Map<SoftCluster, SoftSpring>>();
export function registerCluster(cluster: SoftCluster) {
  const index = next.get(cluster.body) ?? 0;
  ordinal.set(cluster, index);
  next.set(cluster.body, index + 1);
}

export function setMatching(cluster: SoftCluster, input: SoftSpring | false) {
  const body = cluster.body;
  const spring = matchSpring(input);
  if (!spring) {
    active.get(body)?.delete(cluster);
    return;
  }
  let set = active.get(body);
  if (!set) {
    set = new Map();
    active.set(body, set);
  }
  set.set(cluster, spring);
}
export function matchingOf(cluster: SoftCluster) {
  return active.get(cluster.body)?.get(cluster) ?? false;
}
export function matchingSelections(body: SoftBody) {
  const set = active.get(body);
  if (!set?.size) return [];
  return [...set.entries()].sort(([a], [b]) => ordinal.get(a)! - ordinal.get(b)!);
}
