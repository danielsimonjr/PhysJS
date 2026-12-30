/** Directional native sensor reports. Unlike PhysJS pairs, both IDs remain
 * meaningful in a removal event even if the shape slots have been reused. */
import type { Aabb, BodyHandle, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import type { BoxShapeSlots } from './box-chain-slots';
import { boxSensorOverlap, type SensorGeometry } from './box-sensor-geometry';
import type { SpatialDiscovery } from './box-discovery';
import type { boxContactFilter } from './box-filters';
import { BOX_LINEAR_SLOP } from './collision/sweep-target';
import { activeCollider } from './world/handles';
import { colliderProxy } from './collision/contacts';
import { proximity } from './collision/narrowphase';
import { aabbOverlap, contactAabb } from './collision/broadphase';
import type { BoxIslandState } from './box-islands';
import type { Discovery } from './box-proxy-tree';
import { getBodyType, isBodyEnabled } from './world/bodies';

export interface BoxSensorEvent {
  readonly frame: number;
  readonly type: 'sensorBegin' | 'sensorEnd';
  /** Stored Box IDs with a one-based slot, world index and generation. */
  readonly sensorShapeId: bigint;
  readonly visitorShapeId: bigint;
}

/** Native sweep traversal for deferred continuous collision detection. */
export interface BoxSweepState {
  readonly dims: 2 | 3;
  /** Component and sleeping set order for frame-wide sleep decisions. */
  readonly sleep?: BoxIslandState;
  /** Box2D child IDs, generations and reusable slots. */
  readonly shapeSlots?: BoxShapeSlots;
  /** Native body IDs at the checkpoint, including disabled and sleeping bodies. */
  readonly bodies?: ReadonlyMap<bigint, BodyHandle>;
  /** Motion settings by native body ID for restores after slot reuse. */
  readonly safetyFactors?: ReadonlyMap<bigint, number>;
  readonly fastRotation?: ReadonlySet<bigint>;
  /** Bound PhysJS handles in dense native awake-set order, including kinematic targets. */
  readonly awakeBodies?: readonly BodyHandle[];
  /** Source shape IDs, newest first. Only bodies with multiple bound shapes
   * appear here. Older sensor checkpoints use binding insertion order. */
  readonly bodyShapes?: ReadonlyMap<BodyHandle, readonly bigint[]>;
  /** Recorded shape launch boxes, including unpadded endpoints after a free sweep.
   * Keyed by each native dynamic shape's first collider. Older checkpoints
   * reconstruct speculative launch boxes from the current body poses. */
  readonly launchBounds?: ReadonlyMap<ColliderHandle, Aabb>;
  /** Target proxy traversal for callbacks and the bounded sensor hit buffer. */
  readonly discovery: Discovery;
}

/** Retained directional overlaps and candidate ordering for sensorTiming 'box'. */
export interface BoxSensorState extends BoxSweepState {
  /** Present only for historical Box3D missed-parent sensor reports. */
  readonly sensorMissReplay?: 'box3d-0.1.0';
  /** Exact part-level pairs for multi-collider PhysJS checkpoints, including sweeps. */
  readonly childVisitors?: ReadonlyMap<ColliderHandle, readonly ColliderHandle[]>;
  /** Sensor array order, including inactive sensors. Lists are sorted by native slot. */
  readonly visitors: ReadonlyMap<bigint, readonly bigint[]>;
}

type Parts = ReadonlyMap<bigint, readonly ColliderHandle[]>;
type Overlaps = ReadonlyMap<ColliderHandle, readonly ColliderHandle[]>;
const invalid = () => new RangeError('invalid ordered Box sensor state');

/** Check reachability before using a retained tree for sweep ordering.
 * A stale or cyclic state must never enter a discovery traversal. */
export function sweepDiscovery(world: World, parts: Parts, initial: BoxSweepState) {
  if (
    initial.dims !== world.dims ||
    !Array.isArray(initial.discovery?.trees) ||
    initial.discovery.trees.length !== 3 ||
    !Array.isArray(initial.discovery.moves)
  )
    throw invalid();
  const state = structuredClone(initial.discovery);
  const pool = new Map<ColliderHandle, number>();
  for (const list of parts.values()) {
    const h = list[0]!,
      c = world.colliders.byHandle.get(h)!;
    if (isBodyEnabled(world, c.body) && c.enabled !== false) {
      const type = getBodyType(world, c.body);
      pool.set(h, type === 'static' ? 0 : type === 'dynamic' ? 2 : 1);
    }
  }
  if (initial.launchBounds !== undefined) {
    const invalidLaunch = () => new RangeError('invalid Box sweep launch bounds');
    if (!(initial.launchBounds instanceof Map)) throw invalidLaunch();
    for (const [h, box] of initial.launchBounds) {
      if (
        pool.get(h) !== 2 ||
        !Array.isArray(box?.min) ||
        !Array.isArray(box.max) ||
        box.min.length !== 3 ||
        box.max.length !== 3 ||
        (world.dims === 2 && (box.min[2] !== 0 || box.max[2] !== 0)) ||
        ![0, 1, 2].every(
          (k) =>
            Number.isFinite(box.min[k]) && Number.isFinite(box.max[k]) && box.min[k]! <= box.max[k]!
        )
      )
        throw invalidLaunch();
    }
  }
  const moved = new Set(state.moves);
  if (moved.size !== state.moves.length || state.moves.some((h) => !pool.has(h))) throw invalid();
  for (const [kind, t] of state.trees.entries()) {
    if (!t || !(t.nodes instanceof Map) || !Array.isArray(t.free)) throw invalid();
    const limit = t.nodes.size + t.free.length;
    const seen = new Set<number>();
    const claim = (i: number) => {
      if (!Number.isInteger(i) || i < 0 || i >= limit || seen.has(i)) throw invalid();
      seen.add(i);
    };
    for (const i of t.free) claim(i);
    const stack: [number, number][] = t.root === -1 ? [] : [[t.root, -1]];
    while (stack.length) {
      const [id, parent] = stack.pop()!;
      claim(id);
      const n = t.nodes.get(id);
      if (!n || n.parent !== parent || n.bounds?.min?.length !== 3 || n.bounds.max?.length !== 3)
        throw invalid();
      for (let j = 0; j < 3; j++) {
        const lo = n.bounds.min[j]!,
          hi = n.bounds.max[j]!;
        if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) throw invalid();
      }
      if (n.children) {
        if (n.collider !== undefined || !Array.isArray(n.children) || n.children.length !== 2)
          throw invalid();
        for (const k of n.children) stack.push([k, id]);
      } else {
        if (n.collider === undefined || pool.get(n.collider) !== kind) throw invalid();
        pool.delete(n.collider);
      }
    }
    if (seen.size !== limit) throw invalid();
  }
  if (pool.size) throw invalid();
  return state;
}

export class OrderedSensors {
  readonly events: BoxSensorEvent[] = [];
  private readonly order: bigint[] = [];
  private readonly ids = new Map<ColliderHandle, bigint>();
  private readonly previous = new Map<bigint, readonly bigint[]>();
  private readonly retired: bigint[] = [];
  constructor(
    private world: World,
    private parts: Parts,
    visitors: Overlaps,
    private geometry: SensorGeometry,
    initial?: BoxSensorState,
    private readonly misses?: Map<ColliderHandle, ColliderHandle[]>
  ) {
    for (const [id, handles] of parts) this.attach(id, handles);
    if (initial) {
      if (!(initial.visitors instanceof Map) || initial.visitors.size !== this.order.length)
        throw invalid();
      this.order.length = 0;
      for (const [sensor, list] of initial.visitors) {
        if (!this.previous.has(sensor) || !Array.isArray(list)) throw invalid();
        let last = 0n;
        for (const other of list) {
          // An old generation can have been destroyed before recording.
          if (
            typeof other !== 'bigint' ||
            other >> 32n <= last ||
            other >> 63n ||
            other >> 32n === sensor >> 32n ||
            (other & 0xffff0000n) !== (sensor & 0xffff0000n)
          )
            throw invalid();
          last = other >> 32n;
        }
        this.previous.set(sensor, [...list]);
        this.order.push(sensor);
      }
    } else for (const id of this.order) this.previous.set(id, this.sample(id, visitors));
  }
  attach(id: bigint, handles: readonly ColliderHandle[]) {
    for (const h of handles) this.ids.set(h, id);
    if (this.world.colliders.byHandle.get(handles[0]!)!.sensor) {
      this.order.push(id);
      this.previous.set(id, []);
    }
  }
  /** Replacing geometry changes child handles without retiring the sensor. */
  rebind(id: bigint, old: readonly ColliderHandle[]) {
    for (const h of old) this.ids.delete(h);
    for (const h of this.parts.get(id)!) this.ids.set(h, id);
  }
  detach(id: bigint) {
    for (const h of this.parts.get(id)!) this.ids.delete(h);
    const i = this.order.indexOf(id);
    if (i < 0) return;
    // Destruction reports precede ordinary end events. The final sensor
    // fills the hole immediately, changing the next event flush order.
    this.retired.push(id);
    const tail = this.order.pop()!;
    if (i < this.order.length) this.order[i] = tail;
  }
  private sample(id: bigint, visitors: Overlaps) {
    const active = new Set<bigint>();
    for (const h of this.parts.get(id)!) {
      const add = (v: ColliderHandle) => {
        const other = this.ids.get(v);
        if (other !== undefined && other !== id) active.add(other);
      };
      visitors.get(h)?.forEach(add);
      this.misses?.get(h)?.forEach(add);
    }
    return [...active].sort((a, b) => (a < b ? -1 : 1));
  }
  commit(frame: number, visitors: Overlaps) {
    const send = (type: BoxSensorEvent['type'], sensorShapeId: bigint, visitorShapeId: bigint) => {
      this.events.push({ frame, type, sensorShapeId, visitorShapeId });
    };
    for (const id of this.retired) {
      for (const v of this.previous.get(id)!) send('sensorEnd', id, v);
      this.previous.delete(id);
    }
    this.retired.length = 0;
    for (const id of this.order) {
      const active = this.sample(id, visitors);
      const old = new Set(this.previous.get(id));
      for (const v of active) if (!old.delete(v)) send('sensorBegin', id, v);
      for (const v of old) send('sensorEnd', id, v);
      this.previous.set(id, active);
    }
    this.misses?.clear();
  }
  /** Native sensor queries are directional, including between two sensors.
   * Call the host once per padded parent candidate, before testing the parts. */
  *query(
    discovery: SpatialDiscovery,
    subscribed: (a: ColliderHandle, b: ColliderHandle) => boolean,
    accepts: ReturnType<typeof boxContactFilter>
  ) {
    const records = this.world.colliders.byHandle;
    const unbound =
      records.size === this.ids.size ? [] : [...records.keys()].filter((h) => !this.ids.has(h));
    const targets = function* (sensors: readonly ColliderHandle[], bound: boolean) {
      if (bound) {
        yield* discovery.sensorTargets(sensors);
        yield* unbound;
      } else yield* records.keys();
    };
    const sources = this.order.map((id) => this.parts.get(id)!);
    for (const h of unbound) if (records.get(h)!.sensor) sources.push([h]);
    for (const sensors of sources) {
      const a = sensors[0]!;
      const sensor = records.get(a)!;
      if (!activeCollider(this.world, sensor)) continue;
      const bound = this.ids.has(a);
      for (const b of targets(sensors, bound)) {
        const other = records.get(b)!;
        if (
          other.body === sensor.body ||
          !activeCollider(this.world, other) ||
          !subscribed(a, b) ||
          // Native mesh/height pairs are pruned before the host callback.
          // A compound can begin with a mesh and still be an eligible parent.
          (sensor.shape.type === 'triangle' &&
            other.shape.type === 'triangle' &&
            !this.geometry.filters.get(a)?.compound &&
            !this.geometry.filters.get(b)?.compound) ||
          !accepts({ colliderA: a, colliderB: b })
        )
          continue;
        const visitor = bound && this.ids.get(b);
        const children = visitor ? this.parts.get(visitor)! : [b];
        for (const part of sensors)
          for (const child of children)
            if (this.overlaps(part, child)) yield [part, child] as const;
      }
    }
  }
  private overlaps(a: ColliderHandle, b: ColliderHandle) {
    const ca = this.world.colliders.byHandle.get(a)!;
    const cb = this.world.colliders.byHandle.get(b)!;
    if (this.ids.has(a) && this.ids.has(b))
      return boxSensorOverlap(this.world, this.geometry, a, ca, cb);
    const tolerance = this.world.dims === 2 ? 10 * 2 ** -23 : 0.1 * BOX_LINEAR_SLOP;
    // Triangle queries first prune cells using the unexpanded visitor bounds.
    const margin = ca.shape.type === 'triangle' ? 0 : tolerance;
    return (
      aabbOverlap(contactAabb(this.world, ca, margin), contactAabb(this.world, cb)) &&
      proximity(colliderProxy(this.world, ca), colliderProxy(this.world, cb)).separation < tolerance
    );
  }
  /** Resolve live generations for the ordinary, undirected pair stream. */
  bindings(
    subscribed: (sensor: ColliderHandle, visitor: ColliderHandle) => boolean,
    directional = false
  ) {
    const out = new Map<ColliderHandle, ColliderHandle[]>();
    for (const [id, entries] of this.previous) {
      const sensors = this.parts.get(id)!;
      for (const visitorId of entries) {
        const visitors = this.parts.get(visitorId);
        if (!visitors) continue;
        for (const a of sensors) {
          for (const b of visitors) {
            if (!subscribed(a, b)) continue;
            // Native snapshots retain a single shape ID. Recover current
            // part ownership geometrically when the ID covers several parts.
            if (
              this.misses &&
              (this.geometry.filters.get(a)?.compound ||
                this.world.colliders.byHandle.get(a)!.shape.type === 'triangle')
            ) {
              // Native images store shape IDs only. A missed parent has no
              // corresponding physical part, including single-face meshes.
              if (!this.overlaps(a, b)) continue;
            } else if ((sensors.length > 1 || visitors.length > 1) && directional) {
              if (!this.overlaps(a, b)) continue;
            } else if (sensors.length > 1 || visitors.length > 1) {
              const ca = this.world.colliders.byHandle.get(a)!;
              const cb = this.world.colliders.byHandle.get(b)!;
              if (
                !aabbOverlap(contactAabb(this.world, ca), contactAabb(this.world, cb)) ||
                proximity(colliderProxy(this.world, ca), colliderProxy(this.world, cb)).separation >
                  0
              )
                continue;
            }
            const list = out.get(a) ?? [];
            list.push(b);
            out.set(a, list);
          }
        }
      }
    }
    return out;
  }
  restoreChildren(state: Overlaps) {
    if (!(state instanceof Map)) throw invalid();
    for (const [a, list] of state) {
      const sensor = this.ids.get(a);
      const known = sensor !== undefined && this.previous.get(sensor);
      if (
        !known ||
        !Array.isArray(list) ||
        !list.length ||
        list.some((h: ColliderHandle) => !known.includes(this.ids.get(h)!))
      )
        throw invalid();
    }
    return state;
  }
  checkpoint(sweep: BoxSweepState, pairs: Overlaps): BoxSensorState {
    return {
      ...sweep,
      ...(this.misses && { sensorMissReplay: 'box3d-0.1.0' as const }),
      ...((this.misses || this.ids.size > this.parts.size) && {
        childVisitors: structuredClone(pairs),
      }),
      visitors: new Map(this.order.map((id) => [id, this.previous.get(id)!])),
    };
  }
}
