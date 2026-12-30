import type {
  BodyHandle,
  ColliderHandle,
  ContactManifold,
  PairEvent,
  World,
} from '@danielsimonjr/physjs-core';
import type { StepHooks } from './dynamics/solver';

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
  /** Track subscription transitions independently of the ordinary PhysJS queue. */
  commit(frame: number) {
    const now = this.current();
    for (const [key, pair] of this.active)
      if (!now.has(key))
        this.reports.push({
          frame,
          event: { ...pair, type: pair.type === 'sensorBegin' ? 'sensorEnd' : 'contactEnd' },
        });
    for (const [key, event] of now) if (!this.active.has(key)) this.reports.push({ frame, event });
    this.active = now;
  }
  bindings() {
    const result = new Map<bigint, BoxSubscriptions>();
    for (const [id, handles] of this.parts)
      result.set(id, this.subscriptions.get(handles[0]!) ?? disabled);
    return result;
  }
}
