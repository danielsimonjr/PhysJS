import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { partition, takesImpulse } from '../dynamics/partition';
import { solveRows, type SolverBatch, type Row } from '../dynamics/solver';
import { requireSlot } from '../world/handles';
import { getBodyType } from '../world/bodies';
import type { SoftBody } from './soft-body';

type Key = SoftBody | number;

/** Rigid partitions alone don't see elastic links. Join them through mobile
 * lattice nodes, proxies, surface reactions and cluster attachments before
 * assigning a budget. Prescribed supports supply motion but take no impulse. */
export function softIslands(
  world: World,
  bodies: readonly SoftBody[],
  paused: Set<SoftBody>,
  batch: SolverBatch
) {
  const parents = new Map<Key, Key>();
  function root(key: Key) {
    let r = key;
    while (parents.has(r)) r = parents.get(r)!;
    while (key !== r) {
      const next = parents.get(key)!;
      parents.set(key, r);
      key = next;
    }
    return r;
  }
  function join(a: Key, b: Key) {
    const left = root(a),
      right = root(b);
    if (left !== right) parents.set(right, left);
  }
  const extra = new Map<Key, number>();
  function link(s: SoftBody, h: BodyHandle) {
    if (getBodyType(world, h) !== 'dynamic') return;
    join(s, requireSlot(world.bodies, h));
    extra.set(
      s,
      Math.max(extra.get(s) ?? 0, world.solver.bodyOptions?.get(h)?.additionalPgsIterations ?? 0)
    );
  }
  for (const s of bodies) {
    if (paused.has(s)) continue;
    extra.set(s, s.additionalPgsIterations ?? 0);
    for (const h of s.particles) link(s, h);
  }
  function group<T>(make: (batch: SolverBatch, extra: number) => T) {
    const islands = partition(batch).map((island) => {
      let first: number | undefined;
      function connect(row: Row) {
        for (let r: Row | undefined = row; r; r = r.coupled)
          for (const value of [r.a, r.b]) {
            const body = value.source ?? value;
            if (!takesImpulse(body)) continue;
            if (first === undefined) first = body.slot;
            else join(first, body.slot);
          }
      }
      for (const row of island.joints) connect(row);
      for (const p of island.points) connect(p.normal);
      return { first, island };
    });
    const grouped = new Map<Key, SolverBatch & { extra: number }>();
    for (const [s, count] of extra) {
      const id = root(s);
      let value = grouped.get(id);
      if (!value) {
        value = { iterations: batch.iterations, joints: [], points: [], extra: 0 };
        grouped.set(id, value);
      }
      value.extra = Math.max(value.extra, count);
    }
    for (const { first, island } of islands) {
      const target = first === undefined ? undefined : grouped.get(root(first));
      if (!target) {
        solveRows(island);
        continue;
      }
      target.extra = Math.max(target.extra, island.extra);
      for (const joint of island.joints) target.joints.push(joint);
      for (const point of island.points) target.points.push(point);
    }
    const groups = new Map<Key, T>();
    for (const [id, item] of grouped) groups.set(id, make(item, item.extra));
    return { groups: groups.values(), of: (s: SoftBody) => groups.get(root(s))! };
  }
  return { link, join, group };
}
