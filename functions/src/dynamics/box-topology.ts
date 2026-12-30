/** Retire only the graph entries destroyed by a Box topology change. Keep the
 * last frame's event history available until the next solve. */
import type {
  BodyHandle,
  ColliderHandle,
  JointHandle,
  JointRecord,
  World,
} from '@danielsimonjr/physjs-core';

type Match = (a: ColliderHandle, b: ColliderHandle) => boolean;

function retire(world: World, matches: Match, invalid?: (h: ColliderHandle) => boolean) {
  const graph = world.solver.box2D ?? world.solver.box3D;
  if (!graph) return;
  const { box3D, touching } = world.solver;
  for (const [key, p] of touching)
    if (!key.startsWith('sensor:') && matches(p.colliderA, p.colliderB))
      (graph.ended ??= new Map()).set(key, true);
  for (const key of graph.colors.keys()) {
    if (!key.startsWith('c')) continue;
    const split = key.indexOf(',');
    if (
      matches(
        Number(key.slice(1, split)) as ColliderHandle,
        Number(key.slice(split + 1)) as ColliderHandle
      )
    )
      graph.colors.delete(key);
  }
  for (const [key, [a, b]] of box3D?.meshPairs ?? [])
    if (matches(a, b)) {
      graph.colors.delete(key);
      box3D!.meshPairs!.delete(key);
    }
  if (box3D?.allocated) {
    const { bounds, pairs } = box3D.allocated;
    for (const p of pairs)
      if (matches(p.colliderA, p.colliderB))
        (graph.ended ??= new Map()).set(p.colliderA + ':' + p.colliderB, true);
    box3D.allocated = {
      bounds: invalid ? new Map([...bounds].filter(([h]) => !invalid(h))) : bounds,
      pairs: pairs.filter((p) => !matches(p.colliderA, p.colliderB)),
    };
  }
}

export function bodyPairKey(a: BodyHandle, b: BodyHandle) {
  return a < b ? 'b' + a + ':' + b : 'b' + b + ':' + a;
}

/** Body deactivation and geometry edits destroy the old proxy. */
export function dropBoxProxies(world: World, stale: (h: ColliderHandle) => boolean) {
  if (world.solver.box2D || world.solver.box3D)
    retire(world, (a, b) => stale(a) || stale(b), stale);
}

/** Box2D destroys existing contacts on both creation and policy changes.
 * Box3D keeps them on creation but destroys them on a true-to-false edit. */
export function editBoxConnection(
  world: World,
  handle: JointHandle,
  joint: JointRecord,
  old?: JointRecord
) {
  const graph = world.solver.box2D ?? world.solver.box3D;
  if (!graph && !old) return;
  if (
    graph &&
    !old &&
    !world.bodies.disabled?.has(joint.bodyA) &&
    !world.bodies.disabled?.has(joint.bodyB)
  )
    (graph.insertions ??= []).push(handle);
  if (joint.collideConnected || (old ? !old.collideConnected : world.dims === 3)) return;
  const { bodyA, bodyB } = joint;
  const records = world.colliders.byHandle;
  const match = (a: ColliderHandle, b: ColliderHandle) => {
    const x = records.get(a)?.body,
      y = records.get(b)?.body;
    return (x === bodyA && y === bodyB) || (x === bodyB && y === bodyA);
  };
  // Padded subscriptions may be present even before first touch.
  if (graph) (graph.ended ??= new Map()).set(bodyPairKey(bodyA, bodyB), true);
  retire(world, match);
  const discard = (map?: Map<string, unknown>) => {
    if (!map) return;
    for (const key of map.keys()) {
      const split = key.indexOf(':');
      if (
        match(
          Number(key.slice(0, split)) as ColliderHandle,
          Number(key.slice(split + 1)) as ColliderHandle
        )
      )
        map.delete(key);
    }
  };
  discard(world.solver.cache);
  discard(world.solver.contactSimplices?.pairs);
  discard(world.solver.manifolds);
  discard(world.solver.box3D?.footprints);
}

/** Native body joint lists are head-inserted. Re-enabling the second
 * endpoint reinserts live joints newest first, ahead of new contacts. */
export function reconnectBoxJoints(world: World, body: BodyHandle, enabled: boolean) {
  const graph = world.solver.box2D ?? world.solver.box3D;
  if (!graph) return;
  const reconnect: JointHandle[] = [];
  for (const [h, joint] of world.joints.byHandle) {
    if (joint.bodyA !== body && joint.bodyB !== body) continue;
    if (!enabled) graph.colors.delete('j' + h);
    else if (!world.bodies.disabled?.has(joint.bodyA) && !world.bodies.disabled?.has(joint.bodyB))
      reconnect.push(h);
  }
  if (reconnect.length) (graph.insertions ??= []).push(...reconnect.reverse());
}
