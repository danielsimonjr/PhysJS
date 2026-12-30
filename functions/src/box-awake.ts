/** Box's single-worker CCD and proxy updates follow the dense awake solver array. The
 * array contains kinematic targets and bodies without colliders as well as
 * projectiles. Removing any one of them can move a bullet into its slot. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import type { BoxSweepState } from './box-sensors';
import { isSleeping } from './dynamics/sleep';
import { getBodyType, hasBody, isBodyEnabled } from './world/bodies';

export class AwakeOrder {
  private readonly index = new Map<BodyHandle, number>();
  readonly order: BodyHandle[] = [];
  constructor(
    private readonly world: World,
    private readonly bodies: ReadonlyMap<bigint, BodyHandle>,
    state?: BoxSweepState,
    contacts?: readonly BodyHandle[]
  ) {
    const invalid = () => new RangeError('invalid Box awake body order or bindings');
    if (state?.bodies && (!(state.bodies instanceof Map) || state.bodies.size !== bodies.size))
      throw invalid();
    const seen = new Set<BodyHandle>();
    const eligible = new Set<BodyHandle>();
    for (const [id, body] of bodies) {
      if (
        !hasBody(world, body) ||
        seen.has(body) ||
        (state?.bodies && state.bodies.get(id) !== body)
      )
        throw invalid();
      seen.add(body);
      if (this.active(body)) eligible.add(body);
    }
    const entries = state?.awakeBodies ?? contacts;
    // When both histories are restored they refer to the same dense array.
    if (contacts !== undefined) {
      if (!Array.isArray(contacts) || contacts.length !== eligible.size) throw invalid();
      for (let i = 0; i < contacts.length; i++) if (contacts[i] !== entries?.[i]) throw invalid();
    }
    if (entries !== undefined && (!Array.isArray(entries) || entries.length !== eligible.size))
      throw invalid();
    for (const body of entries ?? [...eligible]) {
      if (!eligible.delete(body)) throw invalid();
      this.append(body);
    }
  }
  private active(body: BodyHandle) {
    return (
      isBodyEnabled(this.world, body) &&
      getBodyType(this.world, body) !== 'static' &&
      !isSleeping(this.world, body)
    );
  }
  private append(body: BodyHandle) {
    this.index.set(body, this.order.push(body) - 1);
  }
  remove(body: BodyHandle) {
    const i = this.index.get(body);
    if (i === undefined) return;
    const last = this.order.pop()!;
    this.index.delete(body);
    if (i < this.order.length) {
      this.order[i] = last;
      this.index.set(last, i);
    }
  }
  update(body: BodyHandle) {
    if (!this.active(body)) this.remove(body);
    else if (!this.index.has(body)) this.append(body);
  }
  /** Catch indirect wakes and bodies that went to sleep during a step. */
  refresh() {
    for (const body of this.bodies.values()) this.update(body);
  }
}
