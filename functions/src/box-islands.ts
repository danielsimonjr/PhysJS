/** Frame-wide sleep decisions and dense solver set transfers for Box replay. */
import type { BodyHandle, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import { SOLVER_DEFAULTS } from '@danielsimonjr/physjs-core';
import type { AwakeOrder } from './box-awake';
import { orderedBoxJoints } from './dynamics/box-topology';
import type { BoxContactEvents, BoxContactState } from './box-contact-events';
import { pairKey } from './dynamics/solver';
import { getBoxBodyPose, type BoxBodyFrame } from './box-mass';
import { BoxSleepMotion } from './box-sleep-motion';
import { bodyPose, type Pose } from './collision/pose';
import { isSleeping, wakeBody } from './dynamics/sleep';
import { getBodyType, getLinearVelocity, getAngularVelocity, isBodyEnabled } from './world/bodies';
import { getBodySolverOptions } from './world/body-solver';
import { sleepBody } from './world/mobility';
import { emit } from './world/events';
import { requireSlot } from './world/handles';

/** Native body ordering in each awake island and sleeping solver set. */
export interface BoxIslandState {
  /** Radius in 2D, three native-axis extents in 3D. May predate the
   * current shapes when a mass update was deferred. */
  readonly extents?: ReadonlyMap<BodyHandle, readonly number[]>;
  /** Solid ordered manifolds outside the geometric touch cache, including
   * pairs temporarily absent from the graph while both endpoints sleep. */
  readonly speculative?: readonly (readonly [ColliderHandle, ColliderHandle])[];
  /** Planar resident contact order for WakeTouching, when the solver
   * graph and creation-time subscriptions are both disabled. */
  readonly wakeContacts?: BoxContactState;
  readonly islands: readonly (readonly BodyHandle[])[];
  readonly sleeping: ReadonlyMap<number, readonly BodyHandle[]>;
  readonly free: readonly number[];
  /** Solver-independent native island slots, keyed by the first member. */
  readonly topology?: {
    readonly slots: ReadonlyMap<BodyHandle, number>;
    readonly free: readonly number[];
    readonly dirty: readonly number[];
    readonly pending?: number;
  };
  readonly statics?: BoxIslandState['kinematics'];
  readonly kinematics: ReadonlyMap<
    BodyHandle,
    { readonly canSleep: boolean; readonly threshold: number }
  >;
}

export interface BoxBodyEvent {
  readonly frame: number;
  readonly bodyId: bigint;
  readonly position: readonly number[];
  readonly rotation: readonly number[];
  readonly fellAsleep: boolean;
}

export interface BoxSleepEvent {
  /** Frame containing the step or following the command. */
  readonly frame: number;
  readonly bodyId: bigint;
  readonly type: 'sleep' | 'wake';
  readonly source: 'step' | 'command';
}

type Island = BodyHandle[];
const invalid = () => new RangeError('invalid Box island state');
const F = Math.fround;

export class BoxIslands {
  readonly reports: BoxBodyEvent[] = [];
  readonly changes: BoxSleepEvent[] = [];
  // A solver set can change without changing its island's sparse ID.
  private readonly slots = new Map<Island, number>();
  private readonly unused: number[] = [];
  private readonly dirty = new Set<Island>();
  private pending: Island | undefined;
  private contacts: World['solver']['touching'];
  private readonly retired = new Set<string>();
  private readonly active: Island[] = [];
  private readonly activeIndex = new Map<Island, number>();
  private readonly passive = new Map<BodyHandle, { canSleep: boolean; threshold: number }>();
  private readonly sleeping = new Map<number, Island>();
  private readonly free: number[] = [];
  private readonly owner = new Map<BodyHandle, Island>();
  private readonly id = new Map<BodyHandle, bigint>();
  private readonly dormant = new Map<Island, number>();
  readonly motion: BoxSleepMotion;
  // Public setters clear the PhysJS timer. Box preserves it for a
  // body already in the awake set until the next speed comparison.
  private readonly rest = new Map<BodyHandle, number>();
  private frame = 1;
  private stepping = false;
  private starts = new Map<BodyHandle, Pose>();
  private readonly beforeClip = new Map<BodyHandle, ReturnType<typeof getBoxBodyPose>>();
  private settings: World['solver']['options'];
  constructor(
    private readonly world: World,
    private readonly bodies: ReadonlyMap<bigint, BodyHandle>,
    private readonly awake: AwakeOrder,
    private readonly frames: ReadonlyMap<BodyHandle, BoxBodyFrame>,
    private readonly ordered: boolean,
    state?: BoxIslandState
  ) {
    this.contacts = new Map(world.solver.touching);
    this.motion = new BoxSleepMotion(world, bodies, frames, state?.extents);
    for (const [id, b] of bodies) {
      this.id.set(b, id);
      this.rest.set(b, world.bodies.fields.sleepTimer[requireSlot(world.bodies, b)]!);
    }
    if (state?.speculative !== undefined) {
      const graph = world.solver.box2D ?? world.solver.box3D;
      if (!ordered || !Array.isArray(state.speculative) || !graph?.allocated) throw invalid();
      const slots = new Set(graph.allocated.pairs.map(pairKey));
      for (const pair of state.speculative) {
        if (!Array.isArray(pair) || pair.length !== 2) throw invalid();
        const [colliderA, colliderB] = pair;
        const key = pairKey({ colliderA, colliderB });
        if (!slots.delete(key) || this.contacts.has(key)) throw invalid();
        const a = world.colliders.byHandle.get(colliderA),
          b = world.colliders.byHandle.get(colliderB);
        if (
          !a ||
          !b ||
          a.sensor ||
          b.sensor ||
          !this.id.has(a.body) ||
          !this.id.has(b.body) ||
          !isBodyEnabled(world, a.body) ||
          !isBodyEnabled(world, b.body) ||
          a.body === b.body ||
          (!graph.colors.has('c' + colliderA + ',' + colliderB) &&
            !(this.inactive(a.body) && this.inactive(b.body)))
        )
          throw invalid();
        this.contacts.set(key, { colliderA, colliderB, bodyA: a.body, bodyB: b.body });
      }
    }
    if (!state) {
      for (const b of bodies.values()) this.ensure(b);
      this.sync();
      return;
    }
    if (
      !Array.isArray(state.islands) ||
      !(state.sleeping instanceof Map) ||
      !Array.isArray(state.free)
    )
      throw invalid();
    if (!(state.kinematics instanceof Map) || (state.statics && !(state.statics instanceof Map)))
      throw invalid();
    for (const [b, values] of [...state.kinematics, ...(state.statics ?? [])]) {
      if (
        !this.id.has(b) ||
        (state.kinematics.has(b)
          ? !getBodyType(world, b).startsWith('kinematic') || state.statics?.has(b)
          : getBodyType(world, b) !== 'static') ||
        !values ||
        typeof values.canSleep !== 'boolean' ||
        !(values.threshold >= 0 && Number.isFinite(values.threshold))
      )
        throw invalid();
      this.passive.set(b, { ...values });
    }
    const load = (list: readonly BodyHandle[], asleep: boolean) => {
      if (!Array.isArray(list) || !list.length) throw invalid();
      const group = [...list];
      for (const b of group) {
        if (
          !this.id.has(b) ||
          this.owner.has(b) ||
          !this.eligible(b) ||
          isSleeping(world, b) !== asleep
        )
          throw invalid();
        this.owner.set(b, group);
      }
      return group;
    };
    for (const list of state.islands) this.addActive(load(list, false));
    const slots = new Set<number>();
    const claim = (key: number) => {
      if (
        !Number.isInteger(key) ||
        key < 3 ||
        key >= 3 + state.sleeping.size + state.free.length ||
        slots.has(key)
      )
        throw invalid();
      slots.add(key);
    };
    for (const key of state.free) {
      claim(key);
      this.free.push(key);
    }
    for (const [key, list] of state.sleeping) {
      claim(key);
      const group = load(list, true);
      this.sleeping.set(key, group);
      this.dormant.set(group, key);
    }
    for (const b of bodies.values()) if (this.eligible(b) !== this.owner.has(b)) throw invalid();
    const groups = [...this.active, ...this.sleeping.values()];
    const topology = state.topology;
    if (topology === undefined) {
      for (const group of groups) this.allocate(group);
      return;
    }
    if (
      !topology ||
      !(topology.slots instanceof Map) ||
      topology.slots.size !== groups.length ||
      !Array.isArray(topology.free) ||
      !Array.isArray(topology.dirty)
    )
      throw invalid();
    const byId = new Map<number, Island>();
    const taken = new Set<number>();
    const bind = (key: number) => {
      if (
        !Number.isInteger(key) ||
        key < 0 ||
        key >= groups.length + topology.free.length ||
        taken.has(key)
      )
        throw invalid();
      taken.add(key);
    };
    for (const key of topology.free) {
      bind(key);
      this.unused.push(key);
    }
    for (const group of groups) {
      const key = topology.slots.get(group[0]!)!;
      bind(key);
      this.slots.set(group, key);
      byId.set(key, group);
    }
    for (const key of topology.dirty) {
      const group = byId.get(key);
      if (!group || this.dirty.has(group)) throw invalid();
      this.dirty.add(group);
    }
    if (topology.pending !== undefined) {
      this.pending = byId.get(topology.pending);
      if (!this.pending || !this.dirty.has(this.pending) || this.dormant.has(this.pending))
        throw invalid();
    }
  }
  private allocate(group: Island) {
    this.slots.set(group, this.unused.pop() ?? this.slots.size);
  }
  private release(group: Island) {
    this.unused.push(this.slots.get(group)!);
    this.slots.delete(group);
    this.clean(group);
    this.drop(group);
  }
  private clean(group: Island) {
    this.dirty.delete(group);
    if (this.pending === group) this.pending = undefined;
  }
  checkpoint(wakeContacts?: BoxContactState): BoxIslandState {
    const speculative: [ColliderHandle, ColliderHandle][] = [];
    if (this.ordered)
      for (const [key, pair] of this.contacts)
        if (!this.world.solver.touching.has(key))
          speculative.push([pair.colliderA, pair.colliderB]);
    return {
      ...(speculative.length && { speculative }),
      ...(wakeContacts && { wakeContacts }),
      extents: this.motion.checkpoint(),
      kinematics: new Map(
        [...this.passive].filter(([b]) => getBodyType(this.world, b) !== 'static')
      ),
      statics: new Map([...this.passive].filter(([b]) => getBodyType(this.world, b) === 'static')),
      topology: {
        slots: new Map([...this.slots].map(([group, key]) => [group[0]!, key])),
        free: [...this.unused],
        dirty: [...this.dirty].map((group) => this.slots.get(group)!),
        ...(this.pending && { pending: this.slots.get(this.pending)! }),
      },
      islands: this.active.map((g) => [...g]),
      sleeping: new Map([...this.sleeping].map(([k, g]) => [k, [...g]])),
      free: [...this.free],
    };
  }
  private eligible(b: BodyHandle) {
    return isBodyEnabled(this.world, b) && getBodyType(this.world, b) !== 'static';
  }
  private addActive(group: Island) {
    this.activeIndex.set(group, this.active.push(group) - 1);
  }
  private sleepMember(body: BodyHandle) {
    if (getBodyType(this.world, body) === 'dynamic') return sleepBody(this.world, body);
    const slot = requireSlot(this.world.bodies, body);
    const fields = this.world.bodies.fields;
    for (const v of [fields.linearVelocity, fields.angularVelocity])
      v.fill(0, 3 * slot, 3 * slot + 3);
    fields.asleep[slot] = 1;
    emit(this.world, { type: 'sleep', body });
  }
  registerPassive(body: BodyHandle, canSleep: boolean, threshold: number, asleep: boolean) {
    if (threshold < 0) throw new RangeError('invalid sleep threshold');
    this.passive.set(body, { canSleep, threshold });
    if (asleep) this.sleepMember(body);
  }
  configure(body: BodyHandle, canSleep?: boolean, threshold?: number) {
    if (threshold !== undefined && threshold < 0) throw new RangeError('invalid sleep threshold');
    const prior = getBodySolverOptions(this.world, body);
    if (getBodyType(this.world, body) === 'dynamic') {
      (this.world.solver.bodyOptions ??= new Map()).set(body, {
        ...prior,
        canSleep: canSleep ?? prior.canSleep,
        sleepLinearSpeed: threshold ?? prior.sleepLinearSpeed,
        sleepAngularSpeed: threshold ?? prior.sleepAngularSpeed,
      });
    } else {
      const old = this.passive.get(body);
      this.registerPassive(
        body,
        canSleep ?? old?.canSleep ?? true,
        threshold ?? old?.threshold ?? prior.sleepLinearSpeed,
        false
      );
    }
    if (canSleep === false) this.setAwake(body, true);
  }
  private park(group: Island) {
    const key = this.free.pop() ?? this.sleeping.size + 3;
    this.sleeping.set(key, group);
    this.dormant.set(group, key);
  }
  private drop(group: Island) {
    const key = this.dormant.get(group);
    if (key !== undefined) {
      this.sleeping.delete(key);
      this.dormant.delete(group);
      this.free.push(key);
    } else {
      const at = this.activeIndex.get(group)!;
      this.activeIndex.delete(group);
      const last = this.active.pop()!;
      if (at < this.active.length) {
        this.active[at] = last;
        this.activeIndex.set(last, at);
      }
    }
  }
  private ensure(body: BodyHandle) {
    if (!this.eligible(body) || this.owner.has(body)) return;
    const group = [body];
    this.allocate(group);
    this.owner.set(body, group);
    if (isSleeping(this.world, body)) this.park(group);
    else this.addActive(group);
  }
  private transfer(group: Island, wake: boolean) {
    if (wake !== this.dormant.has(group)) return;
    this.drop(group);
    if (this.pending === group) this.pending = undefined;
    if (wake) this.addActive(group);
    else this.park(group);
    for (const body of group) {
      if (wake) {
        this.rest.delete(body);
        wakeBody(this.world, body);
      } else this.sleepMember(body);
      this.awake.update(body);
      this.changes.push({
        frame: this.frame,
        bodyId: this.id.get(body)!,
        type: wake ? 'wake' : 'sleep',
        source: this.stepping ? 'step' : 'command',
      });
    }
  }
  wakeAll() {
    for (const key of [...this.sleeping.keys()].sort((a, b) => a - b))
      this.transfer(this.sleeping.get(key)!, true);
  }
  setAwake(body: BodyHandle, awake: boolean) {
    this.sync(awake ? undefined : this.owner.get(body));
    const group = this.owner.get(body);
    if (group) this.transfer(group, awake);
  }
  remove(body: BodyHandle, retain = false) {
    if (!retain) {
      this.id.delete(body);
      this.rest.delete(body);
      this.motion.forget(body);
      this.passive.delete(body);
    }
    const group = this.owner.get(body);
    if (!group) return;
    this.owner.delete(body);
    const i = group.indexOf(body);
    const last = group.pop()!;
    if (i < group.length) group[i] = last;
    if (!group.length) this.release(group);
    else this.dirty.add(group);
  }
  observe(body: BodyHandle, id: bigint) {
    // Inactive solver sets pause time. Retain the same value in the
    // world itself so a checkpoint taken during deactivation can resume.
    const time = this.rest.get(body);
    if (time !== undefined)
      this.world.bodies.fields.sleepTimer[requireSlot(this.world.bodies, body)] = time;
    if (getBodyType(this.world, body) === 'dynamic') this.passive.delete(body);
    if (!this.eligible(body)) {
      this.remove(body, true);
      return;
    }
    this.id.set(body, id);
    this.ensure(body);
    const group = this.owner.get(body)!;
    if (this.dormant.has(group) && !isSleeping(this.world, body)) this.transfer(group, true);
  }
  /** The Box2D API traverses the allocated list, including pairs that
   * have not produced a manifold. It never samples newly edited geometry. */
  wakeTouching(body: BodyHandle, contacts?: BoxContactEvents) {
    const { box2D, touching } = this.world.solver;
    const retained = box2D?.allocated ?? contacts?.checkpoint();
    // Older sleep-only checkpoints contain no padded proxy state.
    const pairs = retained?.bounds.size ? retained.pairs : [...touching.values()];
    const records = this.world.colliders.byHandle;
    for (let i = pairs.length - 1; i >= 0; i--) {
      const pair = pairs[i]!;
      const key = pairKey(pair);
      const a = records.get(pair.colliderA),
        b = records.get(pair.colliderB);
      if (
        !a ||
        !b ||
        a.sensor ||
        b.sensor ||
        this.retired.has(key) ||
        box2D?.ended?.has(key) ||
        contacts?.changed.has(pair.colliderA) ||
        contacts?.changed.has(pair.colliderB)
      )
        continue;
      const other = a.body === body ? b.body : b.body === body ? a.body : undefined;
      if (other === undefined) continue;
      const group = this.owner.get(other);
      if (group) this.transfer(group, true);
    }
  }

  /** Destruction unlinks joints before contacts and wakes both endpoints.
   * Disabling retains the joints in the disabled set and only a lost
   * touching contact can wake a sleeping neighbour. */
  disconnect(body: BodyHandle, destroy: boolean) {
    const handles: ColliderHandle[] = [];
    for (const [h, c] of this.world.colliders.byHandle) if (c.body === body) handles.push(h);
    if (!destroy) this.resetProxy(handles);
    for (const h of orderedBoxJoints(this.world, body, destroy)) {
      const joint = this.world.joints.byHandle.get(h)!;
      const linked =
        isBodyEnabled(this.world, joint.bodyA) && isBodyEnabled(this.world, joint.bodyB);
      for (const endpoint of [joint.bodyA, joint.bodyB]) {
        const group = this.owner.get(endpoint);
        if (group) {
          if (destroy) this.transfer(group, true);
          if (linked) this.dirty.add(group);
        }
      }
    }
    if (destroy) this.resetProxy(handles);
  }

  /** The enabled body enters the awake array before its joints reactivate.
   * Attaching to a static anchor leaves a sleeping set undisturbed. */
  reconnect(body: BodyHandle) {
    for (const h of orderedBoxJoints(this.world, body, false)) {
      const joint = this.world.joints.byHandle.get(h)!;
      this.link(joint.bodyA, joint.bodyB);
    }
  }

  /** Proxy reset and removal retire touching contacts immediately, even
   * before another command can deliver an impulse with wake=false. */
  resetProxy(handles: readonly ColliderHandle[], chain = false) {
    const { box2D, box3D } = this.world.solver;
    const touching = this.contacts;
    if (!handles.length || !touching.size) return;
    const selection = new Map(handles.map((h, i) => [h, chain ? i : 0]));
    const graph = box2D ?? box3D;
    const releases: { index: number; bodyA: BodyHandle; bodyB: BodyHandle }[] = [];
    const collect = (key: string) => {
      const pair = touching.get(key);
      if (!pair || this.retired.has(key) || graph?.ended?.has(key) || key.startsWith('sensor:'))
        return;
      const index = selection.get(pair.colliderA) ?? selection.get(pair.colliderB);
      if (index === undefined) return;
      this.retired.add(key);
      releases.push({ index, bodyA: pair.bodyA, bodyB: pair.bodyB });
    };
    // Each native shape walks its body's contacts newest first. Triangle
    // leaders and unallocated paths may only have a touch-cache key.
    const pairs = graph?.allocated?.pairs;
    if (pairs) for (let i = pairs.length - 1; i >= 0; i--) collect(pairKey(pairs[i]!));
    for (const key of [...touching.keys()].reverse()) collect(key);
    // A planar chain destroys the segments in authored order. A flattened
    // mesh or compound destroys all of its subcontacts together.
    if (chain) releases.sort((a, b) => a.index - b.index);
    for (const { bodyA, bodyB } of releases) {
      for (const body of [bodyA, bodyB]) {
        const group = this.owner.get(body);
        if (!group) continue;
        this.transfer(group, true);
        this.dirty.add(group);
      }
    }
  }

  /** General collider setters also wake the owner and new overlaps. Box
   * only wakes the solver sets released above. Undo incidental wakeSlot
   * writes for still-dormant groups, preserving unrelated events. */
  finishProxyEdit(start: number, owner?: BodyHandle) {
    if (!this.sleeping.size) return;
    const { events, bodies } = this.world;
    let keep = start;
    for (let i = start; i < events.length; i++) {
      const e = events[i]!;
      if (e.type === 'wake' && e.body !== owner) {
        const group = this.owner.get(e.body);
        if (group && this.dormant.has(group)) {
          const slot = requireSlot(bodies, e.body);
          bodies.fields.asleep[slot] = 1;
          bodies.fields.sleepTimer[slot] = this.rest.get(e.body) ?? 0;
          continue;
        }
      }
      events[keep++] = e;
    }
    events.length = keep;
  }

  /** A pair newly discovered between sleeping or static endpoints has no
   * active solver set to evaluate it. Retain old sleeping manifolds only. */
  detects(pair: { colliderA: ColliderHandle; colliderB: ColliderHandle }) {
    if (!this.sleeping.size) return true;
    for (const h of [pair.colliderA, pair.colliderB]) {
      const c = this.world.colliders.byHandle.get(h)!;
      const group = this.owner.get(c.body);
      if (c.sensor || (group && !this.dormant.has(group))) return true;
    }
    const key = pairKey(pair);
    return !this.retired.has(key) && this.contacts.has(key);
  }
  // The engines unlink first and wake entire solver sets. A disabled
  // Box3D wake flag leaves even a disconnected set asleep until woken.
  unlink(a: BodyHandle, b: BodyHandle, wake: boolean) {
    this.sync();
    for (const body of [a, b]) {
      const group = this.owner.get(body);
      if (!group) continue;
      this.dirty.add(group);
      if (wake) this.transfer(group, true);
    }
  }
  retype(body: BodyHandle, change: () => void) {
    this.sync();
    const config = getBodySolverOptions(this.world, body);
    const { canSleep, threshold } = this.passive.get(body) ?? {
      canSleep: config.canSleep,
      threshold: config.sleepLinearSpeed,
    };
    const wake = (b: BodyHandle) => {
      const group = this.owner.get(b);
      if (!group) return;
      this.transfer(group, true);
      this.dirty.add(group);
    };
    if (isBodyEnabled(this.world, body)) {
      wake(body);
      for (const j of [...this.world.joints.byHandle.values()].reverse()) {
        if (body === j.bodyA) wake(j.bodyB);
        else if (body === j.bodyB) wake(j.bodyA);
      }
    }
    const timers = this.world.bodies.fields.sleepTimer;
    const slot = requireSlot(this.world.bodies, body);
    const timer = timers[slot]!;
    change();
    timers[slot] = timer;
    this.configure(body, canSleep, threshold);
  }
  targetWakes(body: BodyHandle, velocity: number[], spin: number[]) {
    const limit =
      this.passive.get(body)?.threshold ?? getBodySolverOptions(this.world, body).sleepLinearSpeed;
    return this.motion.target(body, velocity, spin) >= F(limit);
  }
  private inactive(body: BodyHandle) {
    return getBodyType(this.world, body) === 'static' || isSleeping(this.world, body);
  }
  // Broadphase residents alone are not connections. Only a manifold
  // admitted by the ordered solver links two islands. A sleeping set
  // keeps its last manifold until a proxy is retired or it wakes.
  private manifoldEdges() {
    const { touching, box2D, box3D } = this.world.solver;
    const graph = box2D ?? box3D;
    if (!this.ordered || !graph?.allocated) return touching;
    if (!this.stepping) return this.contacts;
    const next = new Map(touching);
    for (const { colliderA, colliderB } of graph.allocated.pairs) {
      const key = pairKey({ colliderA, colliderB });
      if (next.has(key)) continue;
      if (graph.colors.has('c' + colliderA + ',' + colliderB)) {
        const a = this.world.colliders.byHandle.get(colliderA)!,
          b = this.world.colliders.byHandle.get(colliderB)!;
        next.set(key, { colliderA, colliderB, bodyA: a.body, bodyB: b.body });
      } else {
        const old = this.contacts.get(key);
        if (old && !this.retired.has(key) && this.inactive(old.bodyA) && this.inactive(old.bodyB))
          next.set(key, old);
      }
    }
    return next;
  }
  private sync(split?: Island) {
    for (const [id, b] of this.bodies) this.observe(b, id);
    // Even losing a redundant edge to a fixed anchor queues a connectivity
    // check. The remaining mobile bodies may still form one component.
    const touching = this.manifoldEdges();
    for (const [key, pair] of this.contacts) {
      if (key.startsWith('sensor:') || touching.has(key)) continue;
      const group = this.owner.get(pair.bodyA) ?? this.owner.get(pair.bodyB);
      if (group) this.dirty.add(group);
    }
    if (this.stepping) this.retired.clear();
    if (touching !== this.contacts)
      this.contacts = touching === this.world.solver.touching ? new Map(touching) : touching;
    const edges: [BodyHandle, BodyHandle][] = [];
    const parent = new Map<BodyHandle, BodyHandle>();
    const find = (b: BodyHandle) => {
      let root = b;
      while (parent.has(root)) root = parent.get(root)!;
      while (parent.has(b)) {
        const next = parent.get(b)!;
        parent.set(b, root);
        b = next;
      }
      return root;
    };
    const link = (a: BodyHandle, b: BodyHandle) => {
      if (!this.owner.has(a) || !this.owner.has(b)) return;
      if (getBodyType(this.world, a) !== 'dynamic' && getBodyType(this.world, b) !== 'dynamic')
        return;
      const x = find(a),
        y = find(b);
      if (x !== y) parent.set(y, x);
      edges.push([a, b]);
    };
    for (const joint of this.world.joints.byHandle.values()) link(joint.bodyA, joint.bodyB);
    for (const [key, pair] of touching) {
      if (key.startsWith('sensor:') || this.retired.has(key)) continue;
      if (this.world.dims === 2) link(pair.bodyA, pair.bodyB);
      else link(pair.bodyB, pair.bodyA);
    }
    // Keep surviving members in their prior order on a split. Static
    // anchors never join two otherwise independent islands.
    for (const group of [...this.active, ...this.sleeping.values()]) {
      if (group.length < 2) {
        if (group === split) this.clean(group);
        continue;
      }
      if (group !== split || this.dormant.has(group)) {
        const first = find(group[0]!);
        if (group.some((b) => find(b) !== first)) this.dirty.add(group);
        continue;
      }
      this.clean(group);
      const pieces = new Map<BodyHandle, Island>();
      for (const b of group) {
        const key = find(b);
        const piece = pieces.get(key) ?? [];
        piece.push(b);
        pieces.set(key, piece);
      }
      if (pieces.size === 1) continue;
      // Allocate all new pieces before releasing the old slot. The last
      // child then fills its parent's dense solver-array index.
      for (const piece of pieces.values()) {
        this.allocate(piece);
        this.addActive(piece);
        for (const b of piece) this.owner.set(b, piece);
      }
      this.release(group);
    }
    for (const [a, b] of edges) this.link(a, b);
  }
  // A joint between sleeping islands combines their solver sets without
  // waking them. A joint to an active body instead transfers the sleepers.
  link(a: BodyHandle, b: BodyHandle) {
    let ga = this.owner.get(a),
      gb = this.owner.get(b);
    if (!ga || !gb || ga === gb) return;
    if (getBodyType(this.world, a) !== 'dynamic' && getBodyType(this.world, b) !== 'dynamic')
      return;
    if (this.dormant.has(ga) !== this.dormant.has(gb))
      this.transfer(this.dormant.has(ga) ? ga : gb, true);
    if (ga.length < gb.length) [ga, gb] = [gb, ga];
    if (this.dirty.has(gb)) this.dirty.add(ga);
    this.release(gb);
    for (const member of gb) {
      ga.push(member);
      this.owner.set(member, ga);
    }
  }
  wakeJoint(a: BodyHandle, b: BodyHandle) {
    for (const body of [a, b]) {
      const group = this.owner.get(body);
      if (group) this.transfer(group, true);
    }
  }
  /** Collision-only frames can link and wake islands but never move bodies,
   * run the pending split job or advance the sleep timers. */
  refresh() {
    this.stepping = true;
    this.sync();
    this.awake.refresh();
    this.stepping = false;
    this.frame++;
  }
  begin() {
    this.sync(this.pending);
    this.awake.refresh();
    this.settings = this.world.solver.options;
    Object.assign(this.world.solver, {
      options: { ...(this.settings ?? { ...SOLVER_DEFAULTS, warmStart: true }), sleeping: false },
    });
    this.stepping = true;
    this.starts = new Map(this.awake.order.map((body) => [body, bodyPose(this.world, body)]));
  }
  // Box3D writes its move reports before clipping, while Box2D
  // revises the report to include the time-of-impact correction.
  captureMotion() {
    if (this.world.dims === 3)
      for (const b of this.awake.order)
        this.beforeClip.set(b, getBoxBodyPose(this.world, b, this.frames));
  }
  finish(dt: number) {
    const world = this.world;
    Object.assign(world.solver, { options: this.settings });
    this.sync();
    this.awake.refresh();
    const reporting = [...this.awake.order];
    this.motion.refresh();
    const timers = world.bodies.fields.sleepTimer;
    const sleeping = this.settings?.sleeping !== false;
    let longest = 0;
    let candidate: Island | undefined;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const group = this.active[i]!;
      let ready = sleeping;
      for (const b of group) {
        const slot = requireSlot(world.bodies, b);
        const config = getBodySolverOptions(world, b);
        const kinematic = this.passive.get(b);
        const end = bodyPose(world, b),
          start = this.starts.get(b) ?? end;
        const v = getLinearVelocity(world, b),
          omega = getAngularVelocity(world, b);
        const speed = this.motion.speed(b, start, end, v, omega, dt);
        const slow = speed <= F(kinematic?.threshold ?? config.sleepLinearSpeed);
        const elapsed =
          sleeping && (kinematic?.canSleep ?? config.canSleep) && slow
            ? F((this.rest.get(b) ?? 0) + dt)
            : 0;
        timers[slot] = elapsed;
        this.rest.set(b, elapsed);
        ready = ready && elapsed >= 0.5;
        // One split job is selected for the next frame. Even when a
        // neighbour keeps the group awake, a rested member can request it.
        if (elapsed >= 0.5 && this.dirty.has(group) && group.length > 1) {
          ready = false;
          if (
            !candidate ||
            elapsed > longest ||
            (elapsed === longest && this.slots.get(group)! > this.slots.get(candidate)!)
          ) {
            candidate = group;
            longest = elapsed;
          }
        }
      }
      if (ready) this.transfer(group, false);
    }
    this.pending = candidate;
    for (const b of reporting) {
      const id = this.id.get(b);
      if (id === undefined) continue;
      this.reports.push({
        frame: this.frame,
        bodyId: id,
        ...(this.beforeClip.get(b) ?? getBoxBodyPose(world, b, this.frames)),
        fellAsleep: isSleeping(world, b),
      });
    }
    this.beforeClip.clear();
    this.stepping = false;
    this.frame++;
  }
}
