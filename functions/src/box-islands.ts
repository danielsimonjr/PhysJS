/** Frame-wide sleep decisions and dense solver set transfers for Box replay. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { SOLVER_DEFAULTS } from '@danielsimonjr/physjs-core';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { AwakeOrder } from './box-awake';
import { getBoxBodyPose, type BoxBodyFrame } from './box-mass';
import { boxExtents } from './box-safety';
import { colliderProxy } from './collision/contacts';
import { bodyPose, directionToWorld, directionToLocal, type Pose } from './collision/pose';
import { length, sub, dot, neg } from './collision/vector';
import { isSleeping, wakeBody } from './dynamics/sleep';
import { getBodyType, getLinearVelocity, getAngularVelocity, isBodyEnabled } from './world/bodies';
import { getBodySolverOptions } from './world/body-solver';
import { sleepBody } from './world/mobility';
import { emit } from './world/events';
import { requireSlot } from './world/handles';

/** Native body ordering in each awake island and sleeping solver set. */
export interface BoxIslandState {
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

// The spatial speed bound uses the sum of absolute contributions to
// each velocity component from angular motion about two local axes.
function arc(w: readonly number[], r: readonly number[]) {
  const x = Math.abs(w[0]!),
    y = Math.abs(w[1]!),
    z = Math.abs(w[2]!);
  return Math.hypot(y * r[2]! + z * r[1]!, z * r[0]! + x * r[2]!, x * r[1]! + y * r[0]!);
}
function spatialExtents(world: World) {
  const result = new Map<BodyHandle, number[]>();
  for (const c of world.colliders.byHandle.values()) {
    if (
      c.enabled === false ||
      !isBodyEnabled(world, c.body) ||
      getBodyType(world, c.body) === 'static'
    )
      continue;
    const shape = colliderProxy(world, c);
    if (shape.halfSpace) continue;
    const pose = bodyPose(world, c.body);
    const r = result.get(c.body) ?? [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const v = [0, 0, 0];
      v[i] = 1;
      const axis = directionToWorld(pose, v);
      const high = dot(sub(shape.support(axis), pose.position), axis);
      const low = dot(sub(shape.support(neg(axis)), pose.position), axis);
      r[i] = Math.max(r[i]!, Math.max(high, -low) + shape.radius);
    }
    result.set(c.body, r);
  }
  return result;
}

export class BoxIslands {
  readonly reports: BoxBodyEvent[] = [];
  readonly changes: BoxSleepEvent[] = [];
  // A solver set can change without changing its island's sparse ID.
  private readonly slots = new Map<Island, number>();
  private readonly unused: number[] = [];
  private readonly dirty = new Set<Island>();
  private pending: Island | undefined;
  private contacts: World['solver']['touching'];
  private readonly active: Island[] = [];
  private readonly activeIndex = new Map<Island, number>();
  private readonly passive = new Map<BodyHandle, { canSleep: boolean; threshold: number }>();
  private readonly sleeping = new Map<number, Island>();
  private readonly free: number[] = [];
  private readonly owner = new Map<BodyHandle, Island>();
  private readonly id = new Map<BodyHandle, bigint>();
  private readonly dormant = new Map<Island, number>();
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
    state?: BoxIslandState
  ) {
    this.contacts = new Map(world.solver.touching);
    for (const [id, b] of bodies) this.id.set(b, id);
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
  checkpoint(): BoxIslandState {
    return {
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
      if (wake) wakeBody(this.world, body);
      else this.sleepMember(body);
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
  private sync(split?: Island) {
    for (const [id, b] of this.bodies) this.observe(b, id);
    // Even losing a redundant edge to a fixed anchor queues a connectivity
    // check. The remaining mobile bodies may still form one component.
    const touching = this.world.solver.touching;
    for (const [key, pair] of this.contacts) {
      if (key.startsWith('sensor:') || touching.has(key)) continue;
      const group = this.owner.get(pair.bodyA) ?? this.owner.get(pair.bodyB);
      if (group) this.dirty.add(group);
    }
    if (this.contacts.size !== touching.size || this.stepping) this.contacts = new Map(touching);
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
    for (const [key, pair] of this.world.solver.touching) {
      if (key.startsWith('sensor:')) continue;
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
    const planar = world.dims === 2 ? boxExtents(world, undefined, 'sleep') : undefined;
    const spatial = planar ? undefined : spatialExtents(world);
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
        const turn = quaternionMultiply([...end.rotation], [...start.inverse]);
        const delta = turn.slice(1);
        const radius = planar?.get(b)?.max ?? 0;
        const extent = spatial?.get(b) ?? [0, 0, 0];
        const speed =
          Math.hypot(...v) +
          (planar ? Math.abs(omega[0]!) * radius : arc(directionToLocal(end, omega), extent));
        const travel =
          length(sub(end.position, start.position)) +
          (planar
            ? Math.abs(delta[2]!) * Math.abs(turn[0]!) * 2 * radius
            : 2 * arc(directionToLocal(end, delta), extent));
        const slow =
          F(Math.max(speed, (0.5 * travel) / dt)) <=
          F(kinematic?.threshold ?? config.sleepLinearSpeed);
        timers[slot] =
          sleeping && (kinematic?.canSleep ?? config.canSleep) && slow ? F(timers[slot]! + dt) : 0;
        const elapsed = timers[slot]!;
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
