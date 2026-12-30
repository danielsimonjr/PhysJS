import type {
  BodyHandle,
  ColliderHandle,
  ContactManifold,
  PairEvent,
  World,
} from '@danielsimonjr/physjs-core';
import { admitSpatial } from './dynamics/box-spatial';
import { pairKey, type StepHooks, type ContactMaterial } from './dynamics/solver';
import type { chainMixer } from './box-chain-recycling';
import type { BoxContactEvents } from './box-contact-events';
import { colliderProxy } from './collision/contacts';
import { proximity } from './collision/narrowphase';
import { aabbOverlap, contactAabb } from './collision/broadphase';
import { activeCollider } from './world/handles';
import { querySensorOverlaps } from './world/observations';

/** Event types requested for one Box collider. */
export interface BoxSubscriptions {
  readonly sensor: boolean;
  readonly contact: boolean;
  readonly preSolve: boolean;
}

const disabled: BoxSubscriptions = { sensor: false, contact: false, preSolve: false };

/** Track subscriptions and collect event reports during Box replay. */
export class BoxEvents {
  readonly subscriptions = new Map<ColliderHandle, BoxSubscriptions>();
  readonly reports: {
    frame: number;
    event: PairEvent;
    /** On contactEnd in creation mode, did the old broadphase contact survive? */
    retained?: boolean;
  }[] = [];
  private active = new Map<string, PairEvent>();
  private directed?: Map<ColliderHandle, ColliderHandle[]>;

  constructor(
    private world: World,
    private parts: ReadonlyMap<bigint, ColliderHandle[]>,
    private accepts: (contact: Pick<ContactManifold, 'colliderA' | 'colliderB'>) => boolean,
    subscriptions?: ReadonlyMap<bigint, BoxSubscriptions>,
    private preSolve?: (contact: ContactManifold) => boolean,
    readonly contacts?: BoxContactEvents
  ) {
    for (const [id, settings] of subscriptions ?? []) {
      const handles = parts.get(id);
      if (
        !handles ||
        ![settings.sensor, settings.contact, settings.preSolve].every((x) => typeof x === 'boolean')
      )
        throw new RangeError('invalid shape event binding');
      this.edit(handles, settings);
    }
    this.contacts?.bindPreSolve((h) => !!this.subscriptions.get(h)?.preSolve);
    this.active = this.current();
  }
  edit(handles: readonly ColliderHandle[], patch: Partial<BoxSubscriptions>) {
    for (const h of handles)
      this.subscriptions.set(h, { ...(this.subscriptions.get(h) ?? disabled), ...patch });
  }
  onBody(body: BodyHandle, contact: boolean) {
    for (const [handle, c] of this.world.colliders.byHandle)
      if (c.body === body) this.edit([handle], { contact });
  }
  private wantsPreSolve(contact: ContactManifold) {
    return (
      this.contacts?.preSolve(contact) ??
      (this.subscriptions.get(contact.colliderA)?.preSolve ||
        this.subscriptions.get(contact.colliderB)?.preSolve)
    );
  }
  hooks(
    spatialMix?: (contact: ContactManifold) => ContactMaterial | undefined,
    meshMotion?: (contact: ContactManifold) => ContactMaterial | undefined,
    chain?: ReturnType<typeof chainMixer>
  ): StepHooks {
    const callback = this.preSolve;
    const separation = this.contacts?.separation;
    // The solver's manifold list is in collider order. Sample each
    // subscribed clip earlier, in the Box2D graph's contact order.
    const votes = chain && callback && new Map<ContactManifold, boolean>();
    if (chain && separation) {
      separation.chainCallback = (support, contact) => {
        const { segment, visitor, reverse } = support;
        if (
          !this.accepts(
            reverse
              ? { colliderA: visitor, colliderB: segment }
              : { colliderA: segment, colliderB: visitor }
          )
        )
          return;
        const mixed = chain(support, contact);
        if (contact && callback && votes && this.wantsPreSolve(contact)) {
          const accepted = callback(contact);
          if (!accepted) separation.materials.delete(pairKey(contact));
          votes.set(contact, accepted);
        }
        return mixed;
      };
    }
    if (!callback && !spatialMix) return { filter: this.accepts };
    // In ordered Box3D, material callbacks run before a subscribed veto.
    // Keep each sample for the constraint builder, including surface motion.
    const prepared = spatialMix && new Map<ContactManifold, ContactMaterial>();
    return {
      ...(prepared && { preSolve: (contact: ContactManifold) => prepared.get(contact) }),
      filter: (contact) => {
        const vote = votes?.get(contact);
        if (vote !== undefined) return vote;
        if (!this.accepts(contact)) return false;
        const { colliderA: a, colliderB: b } = contact;
        if (
          this.world.colliders.byHandle.get(a)?.sensor ||
          this.world.colliders.byHandle.get(b)?.sensor
        )
          return true;
        if (spatialMix) {
          // The explicit Box3D mesh path uses its own per-point mixers
          // and has no discrete pre-solve veto. CCD is handled separately.
          const mesh = meshMotion?.(contact);
          if (mesh) {
            prepared!.set(contact, mesh);
            return true;
          }
          // Separated fresh sphere pairs have no native manifold. Leave
          // possible retained anchors for the patch mixer to resolve.
          const admitted = admitSpatial(this.world, contact, 1e-12);
          if (admitted || this.contacts?.separation?.projected.has(contact)) {
            const material = spatialMix(contact);
            if (material) prepared!.set(contact, material);
          }
          if (!admitted) return true;
        }
        if (!callback || this.contacts?.heldChain(contact) || !this.wantsPreSolve(contact))
          return true;
        return callback(contact);
      },
    };
  }
  private current() {
    const now = new Map<string, PairEvent>();
    for (const [key, pair] of this.world.solver.touching) {
      const a = this.subscriptions.get(pair.colliderA),
        b = this.subscriptions.get(pair.colliderB);
      const sensor = key.startsWith('sensor:');
      if (sensor) {
        if (a?.sensor && b?.sensor) now.set(key, { ...pair, type: 'sensorBegin' });
        continue;
      }
      // Adjacent triangles can be different PhysJS pairs in one native contact.
      const id = this.contacts?.key(pair) ?? key;
      if ((this.contacts?.enabled(id) ?? (a?.contact || b?.contact)) && !now.has(id))
        now.set(id, { ...pair, type: 'contactBegin' });
    }
    return now;
  }
  wantsSensor(a: ColliderHandle, b: ColliderHandle) {
    return !!this.subscriptions.get(a)?.sensor && !!this.subscriptions.get(b)?.sensor;
  }

  /** A filter, geometry or body change can destroy and recreate the
   * same pair before the next step. Queue its end even if still touching. */
  prepare(frame: number, orderedStep = false) {
    const contacts = this.contacts;
    const ended = (this.world.solver.box2D ?? this.world.solver.box3D)?.ended;
    if (contacts?.changed.size || ended?.size) {
      for (const [key, pair] of this.active) {
        if (
          pair.type !== 'contactBegin' ||
          (!ended?.has(pairKey(pair)) &&
            !contacts?.changed.has(pair.colliderA) &&
            !contacts?.changed.has(pair.colliderB))
        )
          continue;
        this.reports.push({
          frame,
          event: { ...pair, type: 'contactEnd' },
          ...(contacts && { retained: false }),
        });
        this.active.delete(key);
      }
    }
    contacts?.refresh((h) => !!this.subscriptions.get(h)?.contact, orderedStep);
  }

  /** Keep the ordinary detection queue independent of the recording's sensor phase. */
  commit(frame: number, holdSensors = false) {
    this.contacts?.separation?.finishChains();
    const now = this.current();
    if (holdSensors) {
      for (const [key, event] of now) if (event.type === 'sensorBegin') now.delete(key);
      for (const [key, event] of this.active) if (event.type === 'sensorBegin') now.set(key, event);
    }
    this.publish(frame, now);
  }

  private observe(now: Map<string, PairEvent>, first: ColliderHandle, second: ColliderHandle) {
    if (!this.wantsSensor(first, second)) return;
    const [colliderA, colliderB] = first < second ? [first, second] : [second, first];
    const pair = {
      colliderA,
      colliderB,
      bodyA: this.world.colliders.byHandle.get(colliderA)!.body,
      bodyB: this.world.colliders.byHandle.get(colliderB)!.body,
    };
    now.set('sensor:' + pairKey(pair), { type: 'sensorBegin', ...pair });
  }

  /** The ordinary pair stream also needs stable order after restoring a
   * checkpoint, where visitor lists use native slots instead of tree order. */
  private setDirected(
    now: Map<string, PairEvent>,
    visitors: ReadonlyMap<ColliderHandle, Iterable<ColliderHandle>>
  ) {
    this.directed = new Map();
    for (const [sensor, values] of [...visitors].sort(([a], [b]) => a - b)) {
      const handles = [...values].sort((a, b) => a - b);
      if (!handles.length) continue;
      this.directed.set(sensor, handles);
      for (const other of handles) this.observe(now, sensor, other);
    }
  }

  /** A swept visitor can already be outside the sensor at the checkpoint. */
  restoreVisitors(
    visitors: ReadonlyMap<ColliderHandle, readonly ColliderHandle[]>,
    directional = false
  ) {
    const now = new Map<string, PairEvent>();
    for (const [key, event] of this.active) if (event.type === 'contactBegin') now.set(key, event);
    for (const [sensor, handles] of visitors) {
      const a = this.world.colliders.byHandle.get(sensor);
      if (!a?.sensor || !Array.isArray(handles) || new Set(handles).size !== handles.length)
        throw new RangeError('invalid sensor visitor binding');
      for (const visitor of handles) {
        const b = this.world.colliders.byHandle.get(visitor);
        if (!b || a.body === b.body || !this.wantsSensor(sensor, visitor))
          throw new RangeError('invalid sensor visitor binding');
        if (!directional) this.observe(now, sensor, visitor);
      }
    }
    if (directional) this.setDirected(now, visitors);
    this.active = now;
  }

  /** Box2D tests sensor pairs with a two-sided distance proxy, including
   * the back of a chain and both edges of a shared vertex. */
  private *planarVisitors(sensor: ColliderHandle) {
    const world = this.world;
    const shape = world.colliders.byHandle.get(sensor)!;
    if (!activeCollider(world, shape)) return;
    const tolerance = 10 * 2 ** -23;
    const bounds = contactAabb(world, shape, tolerance);
    const a = colliderProxy(world, shape);
    for (const [other, c] of world.colliders.byHandle) {
      if (
        c.body === shape.body ||
        !activeCollider(world, c) ||
        !this.wantsSensor(sensor, other) ||
        !aabbOverlap(bounds, contactAabb(world, c)) ||
        !this.accepts({ colliderA: sensor, colliderB: other })
      )
        continue;
      if (proximity(a, colliderProxy(world, c)).separation < tolerance) yield other;
    }
  }
  /** Merge end poses and fast crossings before emitting transitions. */
  sampleSensors(
    frame: number,
    crossings: readonly (readonly [ColliderHandle, ColliderHandle])[],
    ordered = false,
    directed?: Iterable<readonly [ColliderHandle, ColliderHandle]>
  ) {
    const now = new Map<string, PairEvent>();
    for (const [key, event] of this.active) if (event.type === 'contactBegin') now.set(key, event);
    if (directed) {
      // A pair has one ordinary transition, but each sensor owns its
      // individual visitor decision. Swept pairs arrive mover first.
      const live = new Map<ColliderHandle, Set<ColliderHandle>>();
      const add = (sensor: ColliderHandle, visitor: ColliderHandle) => {
        if (!this.wantsSensor(sensor, visitor)) return;
        const list = live.get(sensor) ?? new Set<ColliderHandle>();
        list.add(visitor);
        live.set(sensor, list);
      };
      for (const [visitor, sensor] of crossings) add(sensor, visitor);
      for (const [sensor, visitor] of directed) add(sensor, visitor);
      this.setDirected(now, live);
      this.publish(frame, now);
      return;
    }
    for (const [a, b] of crossings) this.observe(now, a, b);
    for (const [h, c] of this.world.colliders.byHandle) {
      if (!c.sensor || !this.subscriptions.get(h)?.sensor) continue;
      for (const other of ordered && this.world.dims === 2
        ? this.planarVisitors(h)
        : querySensorOverlaps(this.world, h, this.accepts, {
            includeJointExcluded: true,
          }))
        this.observe(now, h, other);
    }
    this.publish(frame, now);
  }

  private publish(frame: number, now: Map<string, PairEvent>) {
    for (const [key, pair] of this.active)
      if (!now.has(key))
        this.reports.push({
          frame,
          event: { ...pair, type: pair.type === 'sensorBegin' ? 'sensorEnd' : 'contactEnd' },
          ...(this.contacts &&
            pair.type === 'contactBegin' && {
              retained: this.contacts.enabled(key) !== undefined,
            }),
        });
    for (const [key, event] of now) if (!this.active.has(key)) this.reports.push({ frame, event });
    this.active = now;
  }
  visitors() {
    if (this.directed) return this.directed;
    const result = new Map<ColliderHandle, ColliderHandle[]>();
    const add = (a: ColliderHandle, b: ColliderHandle) => {
      if (!this.world.colliders.byHandle.get(a)?.sensor) return;
      const list = result.get(a) ?? [];
      list.push(b);
      result.set(a, list);
    };
    for (const pair of this.active.values()) {
      if (pair.type !== 'sensorBegin') continue;
      add(pair.colliderA, pair.colliderB);
      add(pair.colliderB, pair.colliderA);
    }
    for (const list of result.values()) list.sort((a, b) => a - b);
    return result;
  }
  bindings() {
    const result = new Map<bigint, BoxSubscriptions>();
    for (const [id, handles] of this.parts)
      result.set(id, this.subscriptions.get(handles[0]!) ?? disabled);
    return result;
  }
}
