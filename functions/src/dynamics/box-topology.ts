/** Retire only the graph entries destroyed by a Box topology change. Keep the
 * last frame's event history available until the next solve. */
import { BODY_TYPES } from '@danielsimonjr/physjs-core';
import { requireSlot } from '../world/handles';
import type {
  BodyHandle,
  ColliderHandle,
  JointHandle,
  JointRecord,
  World,
} from '@danielsimonjr/physjs-core';

export const overflow = 23;
type Match = (a: ColliderHandle, b: ColliderHandle) => boolean;

/** Both native graph lists replace a removed entry with the current tail. */
export function removeSerial<T>(list: T[] | undefined, entry: T) {
  if (!list) return;
  const at = list.indexOf(entry);
  if (at < 0) return;
  const last = list.pop()!;
  if (at < list.length) list[at] = last;
}

function retire(world: World, matches: Match, invalid?: (h: ColliderHandle) => boolean) {
  const graph = world.solver.box2D ?? world.solver.box3D;
  if (!graph) return;
  const { box3D, touching } = world.solver;
  for (const [key, p] of touching)
    if (!key.startsWith('sensor:') && matches(p.colliderA, p.colliderB))
      (graph.ended ??= new Map()).set(key, true);
  // A topology edit destroys contacts in body-list order. Each deletion
  // swaps the tail into the hole, so several removals need newest first.
  if (graph.allocated) {
    const { bounds, pairs, deferred } = graph.allocated;
    const free = [...(graph.allocated.free ?? [])];
    for (let i = pairs.length - 1; i >= 0; i--) {
      const p = pairs[i]!;
      if (matches(p.colliderA, p.colliderB)) {
        (graph.ended ??= new Map()).set(p.colliderA + ':' + p.colliderB, true);
        if (p.slot !== undefined) free.push(p.slot);
        const key = 'c' + p.colliderA + ',' + p.colliderB;
        removeSerial(graph.overflowContacts, key);
        graph.colors.delete(key);
      }
    }
    graph.allocated = {
      ...(free.length && { free }),
      ...(deferred && { deferred }),
      bounds: invalid ? new Map([...bounds].filter(([h]) => !invalid(h))) : bounds,
      pairs: pairs.filter((p) => !matches(p.colliderA, p.colliderB)),
    };
  }
  for (const key of graph.colors.keys()) {
    if (!key.startsWith('c')) continue;
    const split = key.indexOf(',');
    if (
      matches(
        Number(key.slice(1, split)) as ColliderHandle,
        Number(key.slice(split + 1)) as ColliderHandle
      )
    ) {
      removeSerial(graph.overflowContacts, key);
      graph.colors.delete(key);
    }
  }
  for (const [key, [a, b]] of box3D?.meshPairs ?? [])
    if (matches(a, b)) {
      removeSerial(graph.overflowContacts, key);
      graph.colors.delete(key);
      box3D!.meshPairs!.delete(key);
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

function unlink(graph: NonNullable<World['solver']['box2D']>, handle: JointHandle) {
  const key = 'j' + handle;
  if (graph.colors.get(key) === overflow) removeSerial(graph.overflowJoints, handle);
  graph.colors.delete(key);
}

/** Removing the last exclusion does not itself move a native proxy. */
export function removeBoxConnection(
  world: World,
  handle: JointHandle,
  joint: JointRecord,
  removingBody = false
) {
  const graph = world.solver.box2D ?? world.solver.box3D;
  if (!graph) return;
  unlink(graph, handle);
  if (!removingBody && !joint.collideConnected)
    (graph.removed ??= new Map()).set(bodyPairKey(joint.bodyA, joint.bodyB), true);
  if (graph.attachments)
    for (const body of [joint.bodyA, joint.bodyB]) {
      const order = graph.attachments.get(body);
      if (!order?.includes(handle)) continue;
      const keep = order.filter((h) => h !== handle);
      if (keep.length > 1) graph.attachments.set(body, keep);
      else graph.attachments.delete(body);
    }
}

/** A collision switch queues one endpoint for pair discovery. For two
 * movable bodies both versions prefer the endpoint with fewer proxies. */
function movedEndpoint(world: World, a: BodyHandle, b: BodyHandle) {
  if (world.dims === 2) {
    const dynamic = (h: BodyHandle) =>
      BODY_TYPES[world.bodies.typeIndex[requireSlot(world.bodies, h)]!]!.dynamic;
    if (!dynamic(a)) return b;
    if (!dynamic(b)) return a;
  }
  let delta = 0;
  for (const c of world.colliders.byHandle.values())
    if (c.body === a) delta++;
    else if (c.body === b) delta--;
  return delta < 0 ? a : b;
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
  const active = joint.enabled !== false;
  const wasActive = old ? old.enabled !== false : false;
  if (graph && wasActive && !active) unlink(graph, handle);
  if (
    graph &&
    active &&
    !wasActive &&
    !world.bodies.disabled?.has(joint.bodyA) &&
    !world.bodies.disabled?.has(joint.bodyB)
  )
    (graph.insertions ??= []).push(handle);
  const excludes = active && !joint.collideConnected;
  const excluded = wasActive && !old!.collideConnected;
  if (graph && excluded && !excludes)
    (graph.rediscover ??= new Map()).set(movedEndpoint(world, joint.bodyA, joint.bodyB), true);
  if (!excludes || (old ? excluded : world.dims === 3)) return;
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

/** Native joint lists are head-inserted. An image can retain an older
 * allocation sequence when low-numbered joint slots have been reused. */
export function orderedBoxJoints(world: World, body: BodyHandle, includeDisabled: boolean) {
  const reconnect: JointHandle[] = [];
  for (const [h, joint] of world.joints.byHandle) {
    if (joint.bodyA !== body && joint.bodyB !== body) continue;
    if (
      includeDisabled ||
      (!world.bodies.disabled?.has(joint.bodyA) && !world.bodies.disabled?.has(joint.bodyB))
    )
      reconnect.push(h);
  }
  if (!reconnect.length) return reconnect;
  const imported = (world.solver.box2D ?? world.solver.box3D)?.attachments?.get(body);
  let order = reconnect.reverse();
  if (imported) {
    // Post-image additions are newer than every retained native attachment.
    const prior = new Set(imported);
    const active = new Set(order);
    order = [...order.filter((h) => !prior.has(h)), ...imported.filter((h) => active.has(h))];
  }
  return order;
}

/** Re-enabling the second endpoint reinserts live joints ahead of new contacts. */
export function reconnectBoxJoints(world: World, body: BodyHandle, enabled: boolean) {
  const graph = world.solver.box2D ?? world.solver.box3D;
  if (!graph) return;
  const order = orderedBoxJoints(world, body, !enabled);
  for (const handle of order)
    if (enabled) (graph.insertions ??= []).push(handle);
    else unlink(graph, handle);
}
