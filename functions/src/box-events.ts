import type {
  BodyHandle,
  ColliderHandle,
  ContactManifold,
  PairEvent,
  World,
} from '@danielsimonjr/physjs-core';
import { pairKey, type StepHooks } from './dynamics/solver';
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
  readonly reports: { frame: number; event: PairEvent }[] = [];
  private active = new Map<string, PairEvent>();

  constructor(
    private world: World,
    private parts: ReadonlyMap<bigint, ColliderHandle[]>,
    private accepts: (contact: ContactManifold) => boolean,
    subscriptions?: ReadonlyMap<bigint, BoxSubscriptions>,
    private preSolve?: (contact: ContactManifold) => boolean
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
  hooks(): StepHooks {
    const callback = this.preSolve;
    return callback
      ? {
          filter: (contact) => {
            if (!this.accepts(contact)) return false;
            const { colliderA: a, colliderB: b } = contact;
            if (
              this.world.colliders.byHandle.get(a)?.sensor ||
              this.world.colliders.byHandle.get(b)?.sensor
            )
              return true;
            if (!this.subscriptions.get(a)?.preSolve && !this.subscriptions.get(b)?.preSolve)
              return true;
            return callback(contact);
          },
        }
      : { filter: this.accepts };
  }
  private current() {
    const now = new Map<string, PairEvent>();
    for (const [key, pair] of this.world.solver.touching) {
      const a = this.subscriptions.get(pair.colliderA),
        b = this.subscriptions.get(pair.colliderB);
      const sensor = key.startsWith('sensor:');
      if (sensor ? a?.sensor && b?.sensor : a?.contact || b?.contact) {
        now.set(key, { ...pair, type: sensor ? 'sensorBegin' : 'contactBegin' });
      }
    }
    return now;
  }
  wantsSensor(a: ColliderHandle, b: ColliderHandle) {
    return !!this.subscriptions.get(a)?.sensor && !!this.subscriptions.get(b)?.sensor;
  }

  /** Keep the ordinary detection queue independent of the recording's sensor phase. */
  commit(frame: number, holdSensors = false) {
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

  /** A swept visitor can already be outside the sensor at the checkpoint. */
  restoreVisitors(visitors: ReadonlyMap<ColliderHandle, readonly ColliderHandle[]>) {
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
        this.observe(now, sensor, visitor);
      }
    }
    this.active = now;
  }

  /** Merge end poses and fast crossings before emitting transitions. */
  sampleSensors(frame: number, crossings: readonly (readonly [ColliderHandle, ColliderHandle])[]) {
    const now = new Map<string, PairEvent>();
    for (const [key, event] of this.active) if (event.type === 'contactBegin') now.set(key, event);
    for (const [a, b] of crossings) this.observe(now, a, b);
    for (const [h, c] of this.world.colliders.byHandle) {
      if (!c.sensor || !this.subscriptions.get(h)?.sensor) continue;
      for (const other of querySensorOverlaps(this.world, h, this.accepts, {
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
        });
    for (const [key, event] of now) if (!this.active.has(key)) this.reports.push({ frame, event });
    this.active = now;
  }
  visitors() {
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
