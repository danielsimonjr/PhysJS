/** Native solid contact transitions use the ordered manifold lifetime,
 * including any admitted speculative points. */
import type { ColliderHandle, World } from '@danielsimonjr/physjs-core';
import type { BoxContactEvents, BoxContactState } from './box-contact-events';
import type { BoxShapeFilter } from './box-filters';
import { boxContactEndpoints, type BoxContactEndpoints } from './box-hits';
import { isSleeping } from './dynamics/sleep';
import { pairKey } from './dynamics/solver';
import { getBodyType } from './world/bodies';

interface ActiveContact extends BoxContactEndpoints {
  /** Zero-based native slot. A destroyed contact's slot can immediately be reused. */
  readonly contactSlot: number;
}

/** Ordered replay transition. Handles and shape IDs refer to the original
 * endpoints, which can have been destroyed by the time an end is delivered. */
export type BoxContactEvent = ActiveContact & { readonly frame: number } & (
    | { readonly type: 'contactBegin' }
    | {
        readonly type: 'contactEnd';
        /** The same broadphase allocation survived the frame. */
        readonly retained: boolean;
      }
  );

const bySlot = (a: ActiveContact, b: ActiveContact) => a.contactSlot - b.contactSlot;

export class BoxTransitions {
  readonly events: BoxContactEvent[] = [];
  active = new Map<string, ActiveContact>();

  constructor(
    private readonly world: World,
    private readonly contacts: BoxContactEvents,
    private readonly filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
    initial?: BoxContactState
  ) {
    const allocated = this.graph?.allocated;
    if (allocated?.pairs.length && !initial)
      throw new RangeError('missing Box contact subscriptions at restart');
    const saved = new Map(initial?.pairs.map((p) => [pairKey(p), p.touching]));
    // Legacy checkpoints have neither explicit manifold bits nor a graph
    // colour for sleeping contacts. Recover those from the touch cache.
    const touching = new Set<string>();
    for (const [key, pair] of world.solver.touching)
      if (!key.startsWith('sensor:')) touching.add(contacts.key(pair));
    this.active = this.current(
      (key, manifold) => saved.get(key) ?? (manifold || touching.has(key))
    );
    for (const [key, enabled] of saved)
      if (enabled && !this.active.has(key))
        throw new RangeError('invalid active Box contact binding');
  }
  private get graph() {
    return this.world.solver.box2D ?? this.world.solver.box3D;
  }

  private current(keep: (key: string, manifold: boolean) => boolean) {
    const graph = this.graph;
    const now = new Map<string, ActiveContact>();
    if (!graph?.allocated) return now;
    // Triangle representatives can change as a patch crosses a seam.
    // One native child still owns just one broadphase allocation.
    const mesh = new Set<string>();
    for (const [name, [colliderA, colliderB]] of this.world.solver.box3D?.meshPairs ?? []) {
      if (graph.colors.has(name)) mesh.add(this.contacts.key({ colliderA, colliderB }));
    }
    for (const [index, pair] of graph.allocated.pairs.entries()) {
      const key = pairKey(pair);
      if (!this.contacts.enabled(key)) continue;
      const { colliderA: a, colliderB: b } = pair;
      if (!keep(key, graph.colors.has('c' + a + ',' + b) || mesh.has(key))) continue;
      now.set(key, {
        ...boxContactEndpoints(this.world, this.filters, a, b, !!pair.reversed),
        contactSlot: pair.slot ?? index,
      });
    }
    return now;
  }

  prepare(frame: number) {
    const graph = this.graph;
    const changed = this.contacts.changed;
    if (!graph?.ended?.size && !changed.size) return;
    // Commands run before collision finalization. The free stack records
    // their exact release order, even if every slot is about to be reused.
    const release = new Map(graph?.allocated?.free?.map((slot, i) => [slot, i]));
    const removed: ActiveContact[] = [];
    for (const [key, contact] of this.active) {
      if (
        !graph?.ended?.has(key) &&
        !changed.has(contact.colliderA) &&
        !changed.has(contact.colliderB)
      )
        continue;
      this.active.delete(key);
      removed.push(contact);
    }
    const order = (p: ActiveContact) => release.get(p.contactSlot) ?? Infinity;
    removed.sort((a, b) => order(a) - order(b));
    for (const p of removed) this.events.push({ ...p, frame, type: 'contactEnd', retained: false });
  }

  commit(frame: number) {
    const dormant = (body: ActiveContact['bodyA']) =>
      getBodyType(this.world, body) === 'static' || isSleeping(this.world, body);
    const now = this.current((key, manifold) => {
      if (manifold) return true;
      // Sleeping islands temporarily leave the constraint graph.
      const previous = this.active.get(key);
      return !!previous && dormant(previous.bodyA) && dormant(previous.bodyB);
    });
    const ending: BoxContactEvent[] = [],
      beginning: BoxContactEvent[] = [];
    let slots: Map<string, number> | undefined;
    for (const [key, old] of this.active) {
      if (now.get(key)?.contactSlot === old.contactSlot) continue;
      slots ??= new Map(this.graph?.allocated?.pairs.map((p, i) => [pairKey(p), p.slot ?? i]));
      ending.push({
        ...old,
        frame,
        type: 'contactEnd',
        retained: slots.get(key) === old.contactSlot,
      });
    }
    for (const [key, pair] of now)
      if (this.active.get(key)?.contactSlot !== pair.contactSlot)
        beginning.push({ ...pair, frame, type: 'contactBegin' });
    // Native begin and end arrays have independent ascending slot order.
    for (const e of ending.sort(bySlot)) this.events.push(e);
    for (const e of beginning.sort(bySlot)) this.events.push(e);
    this.active = now;
  }
}
