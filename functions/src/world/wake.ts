/**
 * Waking connected bodies across touching contacts and joints.
 * Matches Box2D (`b2Body_WakeTouching`) and Box3D (`b3Body_WakeTouching`)
 * semantics on live worlds.
 */

import {
  BODY_TYPES,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type ContactManifold,
  type World,
} from '@danielsimonjr/physjs-core';
import { findContacts } from '../collision/contacts';
import { isSleeping, wakeBody } from '../dynamics/sleep';
import { jointLinks } from '../joints/rows';
import { disabledSlot, requireSlot, slotOf } from './handles';
import { rejectUnknownKeys, requireRecord } from './validate';

/** Options for {@link wakeTouching}. */
export interface WakeTouchingOptions {
  /** Also wake sleeping dynamic bodies transitively linked through contacts or joints. Default true. */
  readonly propagate?: boolean;
  /** Optional contact filter; return false to ignore a physical contact pair. */
  readonly filter?: (contact: ContactManifold) => boolean;
}

const WAKE_KEYS: ReadonlySet<string> = new Set(['propagate', 'filter']);

function isActiveDynamic(world: World, body: BodyHandle): number {
  const slot = slotOf(world.bodies, body);
  if (slot < 0 || disabledSlot(world.bodies, slot)) return -1;
  return BODY_TYPES[world.bodies.typeIndex[slot]!]!.dynamic ? slot : -1;
}

/**
 * Wakes sleeping dynamic bodies touching `body` through non-sensor contacts
 * (and, unless `propagate: false`, any sleeping dynamic bodies transitively
 * connected to them through contacts or non-filter joints). Returns the
 * handles of sleeping dynamic bodies woken by this call, in slot order.
 */
export function wakeTouching(
  world: World,
  body: BodyHandle,
  options?: WakeTouchingOptions
): BodyHandle[] {
  requireSlot(world.bodies, body);
  if (options !== undefined) {
    const raw: unknown = options;
    requireRecord('wakeTouching options', raw);
    rejectUnknownKeys('wakeTouching options', raw, WAKE_KEYS);
    if (options.propagate !== undefined && typeof options.propagate !== 'boolean') {
      throw new TypeError('wakeTouching.propagate must be a boolean');
    }
    if (options.filter !== undefined && typeof options.filter !== 'function') {
      throw new TypeError('wakeTouching.filter must be a function');
    }
  }
  const propagate = options?.propagate ?? true;
  const filter = options?.filter;
  const margin = world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin;
  const byHandle = world.colliders.byHandle;
  const contacts = findContacts(world, { margin }).filter((m) => {
    const a = byHandle.get(m.colliderA);
    const b = byHandle.get(m.colliderB);
    if (!a || !b || a.sensor || b.sensor) return false;
    return !filter || filter(m);
  });

  const reached = new Map<BodyHandle, number>();
  const seed = (other: BodyHandle) => {
    if (other === body || reached.has(other)) return;
    const slot = isActiveDynamic(world, other);
    if (slot >= 0) reached.set(other, slot);
  };

  for (const m of contacts) {
    if (m.bodyA === body) seed(m.bodyB);
    else if (m.bodyB === body) seed(m.bodyA);
  }
  if (!filter) {
    for (const [key, pair] of world.solver.touching) {
      if (key.startsWith('sensor:')) continue;
      if (pair.bodyA === body) seed(pair.bodyB);
      else if (pair.bodyB === body) seed(pair.bodyA);
    }
  }

  if (propagate && reached.size > 0) {
    const adj = new Map<BodyHandle, BodyHandle[]>();
    const addEdge = (a: BodyHandle, b: BodyHandle) => {
      if (a === b || isActiveDynamic(world, a) < 0 || isActiveDynamic(world, b) < 0) return;
      let listA = adj.get(a);
      if (!listA) adj.set(a, (listA = []));
      listA.push(b);
      let listB = adj.get(b);
      if (!listB) adj.set(b, (listB = []));
      listB.push(a);
    };
    for (const m of contacts) addEdge(m.bodyA, m.bodyB);
    if (!filter) {
      for (const [key, pair] of world.solver.touching) {
        if (!key.startsWith('sensor:')) addEdge(pair.bodyA, pair.bodyB);
      }
    }
    for (const link of jointLinks(world)) addEdge(link.bodyA, link.bodyB);

    const queue = [...reached.keys()];
    for (let i = 0; i < queue.length; i++) {
      const current = queue[i]!;
      const neighbors = adj.get(current);
      if (!neighbors) continue;
      for (const next of neighbors) {
        if (reached.has(next)) continue;
        const slot = isActiveDynamic(world, next);
        if (slot >= 0) {
          reached.set(next, slot);
          queue.push(next);
        }
      }
    }
  }

  const ordered = [...reached.entries()].sort((a, b) => a[1] - b[1]);
  const woken: BodyHandle[] = [];
  for (const [handle] of ordered) {
    const wasAsleep = isSleeping(world, handle);
    wakeBody(world, handle);
    if (wasAsleep) woken.push(handle);
  }
  return woken;
}
