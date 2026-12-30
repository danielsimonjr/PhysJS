/** Pair allocation and sweep order for Box recordings. Separate from the shape
 * filtering and from the broadphase used for PhysJS scene queries. */
import type { Aabb, BodyHandle, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import { createDynamicTree } from './collision/dynamic-tree';
import { compoundEventBounds } from './box-contact-events';
import { boxPadding, containsBox, type BoxProxyState } from './box-proxies';
import { ProxyTree, type Discovery } from './box-proxy-tree';
import type { BoxShapeFilter } from './box-filters';
import type { Image } from './box-snapshot';
import type { AwakeOrder } from './box-awake';
import { makePose, pointToLocal } from './collision/pose';
import { getBoxBodyPose } from './box-mass';
import type { SensorGeometry } from './box-sensor-geometry';
import { getBodyType, isBodyEnabled } from './world/bodies';

type Tree = Discovery['trees'][number];
type Leaf = { tree: number; id: number };
type Pair = { colliderA: ColliderHandle; colliderB: ColliderHandle };
const empty = (): Tree => ({ root: -1, nodes: new Map(), free: [] });

/** Box2D keeps sibling pairs adjacent with separate parent and proxy
 * arrays. Preserve child order but compact active nodes to local indices. */
export function readPlanarDiscovery(
  r: Image,
  offsets: number[],
  slots: ReadonlyMap<number, { id: bigint }>,
  parts: ReadonlyMap<bigint, ColliderHandle[]>
): Discovery {
  const leaves = new Set<ColliderHandle>();
  const trees = offsets.map((at) => {
    const tree = empty(),
      end = r.i32(at),
      count = r.i32(at + 12),
      capacity = r.i32(at + 16);
    if (end < 2 || end % 2) throw new RangeError('invalid planar discovery size');
    if (!count) return tree;
    const nodes = at + 28,
      parents = nodes + 32 * end,
      proxies = parents + 4 * end;
    const seen = new Set<number>();
    const stack: [number, number, number, 0 | 1][] = [[0, -1, -1, 0]];
    while (stack.length) {
      const [index, previous, parent, side] = stack.pop()!;
      if (index < 0 || index >= end || seen.has(index) || r.i32(parents + 4 * index) !== previous)
        throw new RangeError('invalid planar discovery branch');
      seen.add(index);
      const id = tree.nodes.size;
      if (parent === -1) tree.root = id;
      else tree.nodes.get(parent)!.children![side] = id;
      const p = nodes + 32 * index;
      const cursor = r.atOffset(p);
      const point = (): [number, number, number] => [cursor.number(), cursor.number(), 0];
      const bounds = { min: point(), max: point() };
      if (bounds.min.some((v, i) => v > bounds.max[i]!))
        throw new RangeError('invalid planar discovery bounds');
      const flags = r.i32(p + 24),
        key = flags & 0x3fffffff;
      if (flags < 0) {
        const shape = r.i32(p + 28),
          binding = slots.get(shape);
        const collider = binding && parts.get(binding.id)?.[0];
        const proxy = proxies + 24 * key;
        if (
          !collider ||
          leaves.has(collider) ||
          key >= capacity ||
          r.i32(proxy) !== shape ||
          r.i32(proxy + 16) !== index
        )
          throw new RangeError('invalid planar discovery leaf');
        leaves.add(collider);
        tree.nodes.set(id, {
          parent,
          bounds,
          collider,
          ...(flags & 0x40000000 && { enlarged: true }),
        });
      } else {
        if (key < 2 || key % 2) throw new RangeError('invalid planar discovery pair');
        tree.nodes.set(id, {
          parent,
          bounds,
          children: [-1, -1],
          ...(flags & 0x40000000 && { enlarged: true }),
        });
        stack.push([key + 1, index, id, 1], [key, index, id, 0]);
      }
    }
    if (tree.nodes.size !== 2 * count - 1)
      throw new RangeError('inconsistent planar discovery tree size');
    return tree;
  });
  return { trees, moves: [] };
}

/** Follow active branches and the free list separately, validating a
 * disjoint partition before making the decoded ordering available. */
export function readDiscovery(
  r: Image,
  offsets: number[],
  moves: { start: number; count: number },
  proxies: ReadonlyMap<bigint, number>,
  parts: ReadonlyMap<bigint, ColliderHandle[]>,
  proxyState: BoxProxyState,
  filters?: Map<ColliderHandle, BoxShapeFilter>
): Discovery {
  const bindings = new Map<number, { owner: number; handles: ColliderHandle[] }>();
  for (const [id, base] of proxies)
    bindings.set(r.i32(base + 20), {
      owner: Number(id >> 32n) - 1,
      handles: parts.get(id)!,
    });
  const trees = offsets.map((at, type) => {
    const tree = empty(),
      count = r.i32(at + 12),
      capacity = r.i32(at + 16);
    tree.root = r.i32(at + 8);
    const address = (id: number) => {
      if (id < 0 || id >= capacity) throw new RangeError('invalid discovery node');
      return at + 28 + 48 * id;
    };
    const visit: [number, number][] = tree.root === -1 ? [] : [[tree.root, -1]];
    let leaves = 0;
    while (visit.length) {
      const [id, parent] = visit.pop()!,
        p = address(id),
        flags = r.u16(p + 46);
      if (!(flags & 1) || r.i32(p + 40) !== parent || tree.nodes.has(id))
        throw new RangeError('invalid discovery branch');
      const value = r.atOffset(p);
      const triple = (): [number, number, number] => [
        value.number(),
        value.number(),
        value.number(),
      ];
      const bounds = { min: triple(), max: triple() };
      if (bounds.min.some((v, i) => v > bounds.max[i]!))
        throw new RangeError('invalid discovery bounds');
      if (flags & 4) {
        const key = 4 * id + type,
          leaf = bindings.get(key);
        if (!leaf || leaf.owner !== r.i32(p + 32) || r.i32(p + 36) !== 0)
          throw new RangeError('unbound discovery leaf');
        bindings.delete(key);
        if (filters) {
          const category = r.view.getBigUint64(p + 24, true);
          for (const h of leaf.handles) {
            const f = filters.get(h)!;
            if (f.categoryBits !== category) filters.set(h, { ...f, proxyCategoryBits: category });
          }
        }
        tree.nodes.set(id, { parent, bounds, collider: leaf.handles[0]! });
        leaves++;
      } else {
        const left = r.i32(p + 32),
          right = r.i32(p + 36);
        visit.push([left, id], [right, id]);
        tree.nodes.set(id, {
          parent,
          bounds,
          children: [left, right],
          ...(flags & 2 && { enlarged: true }),
        });
      }
    }
    if (tree.nodes.size !== count || leaves !== r.i32(at + 24))
      throw new RangeError('inconsistent discovery tree size');
    const free = new Set<number>();
    for (let id = r.i32(at + 20); id !== -1;) {
      if (tree.nodes.has(id) || free.has(id)) throw new RangeError('invalid discovery free list');
      free.add(id);
      id = r.i32(address(id) + 40);
    }
    if (count + free.size !== capacity) throw new RangeError('incomplete discovery free list');
    // Leave the unused sequential suffix implicit.
    let end = capacity;
    for (const i of [...free].reverse()) {
      if (i === end - 1 && !tree.free.length) end--;
      else tree.free.push(i);
    }
    return tree;
  });
  if (bindings.size) throw new RangeError('unclaimed discovery proxy');
  const pending = new Set<ColliderHandle>();
  for (let i = 0; i < moves.count; i++) {
    const key = r.i32(moves.start + 4 * i);
    const handle = trees[key & 3]?.nodes.get(key >>> 2)?.collider;
    if (!handle || pending.has(handle)) throw new RangeError('invalid moved proxy');
    pending.add(handle);
  }
  for (const [id, p] of proxyState.shapes)
    if (p.moved !== pending.has(parts.get(id)![0]!))
      throw new RangeError('inconsistent discovery queue');
  return { trees, moves: [...pending] };
}

function pad(bounds: Aabb, amount: number, planar: boolean): Aabb {
  const f = Math.fround;
  const shift = (v: number, d: number) => f(f(v) + f(d));
  return {
    min: [
      shift(bounds.min[0], -amount),
      shift(bounds.min[1], -amount),
      planar ? 0 : shift(bounds.min[2], -amount),
    ],
    max: [
      shift(bounds.max[0], amount),
      shift(bounds.max[1], amount),
      planar ? 0 : shift(bounds.max[2], amount),
    ],
  };
}

type SpatialParents = Pick<SensorGeometry, 'frames' | 'filters'>;

/** Directed Box3D sensors and continuous filters query the rotated parent
 * box, even in a hole or a gap between children. Free sweep endpoints have
 * no speculative distance. Older checkpoints fall back to child support. */
export function spatialSensorBounds(
  world: World,
  handles: readonly ColliderHandle[],
  sensors: SpatialParents,
  speculative = 0.02
): Aabb {
  const first = handles[0]!;
  const outer = sensors.filters.get(first)?.sensorBounds;
  if (!outer) return pad(compoundEventBounds(world, handles, 0), speculative, false);
  const body = world.colliders.byHandle.get(first)!.body;
  const { position, rotation } = getBoxBodyPose(world, body, sensors.frames);
  return transformedBox(outer, position, rotation, speculative);
}
function transformedBox(
  outer: Aabb,
  position: readonly number[],
  rotation: readonly number[],
  speculative: number
) {
  // A round-off at the edge of an empty region can decide a host veto.
  // Match the single-precision rotation of the center and the |R|h extent.
  const f = Math.fround;
  const w = f(rotation[0]!);
  const v = rotation.slice(1).map(f);
  const local = outer.min.map((lo, i) => 0.5 * f(outer.max[i]! + lo));
  const half = outer.min.map((lo, i) => 0.5 * f(outer.max[i]! - lo));
  function crossPart(p: number[], i: number) {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return f(f(v[j]! * p[k]!) - f(v[k]! * p[j]!));
  }
  const spin = local.map((x, i) => f(crossPart(local, i) + f(w * x)));
  const min: [number, number, number] = [0, 0, 0],
    max: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const center = f(f(position[i]!) + f(local[i]! + 2 * crossPart(spin, i)));
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    const x = v[i]!,
      y = v[j]!,
      z = v[k]!;
    const row = [0, 0, 0];
    row[i] = f(1 - 2 * f(f(y * y) + f(z * z)));
    row[j] = 2 * f(f(x * y) - f(w * z));
    row[k] = 2 * f(f(x * z) + f(w * y));
    const extent = row.reduce((sum, value, axis) => f(sum + f(Math.abs(value) * half[axis]!)), 0);
    min[i] = f(center - extent);
    max[i] = f(center + extent);
  }
  return pad({ min, max }, speculative, false);
}

export class SpatialDiscovery {
  readonly state: Discovery;
  private readonly trees: ProxyTree[];
  private readonly leaves = new Map<ColliderHandle, Leaf>();
  private readonly moves = new Map<ColliderHandle, number>();
  private readonly owners = new Map<ColliderHandle, ColliderHandle>();
  private readonly members = new Map<BodyHandle, Set<ColliderHandle[]>>();
  constructor(
    private readonly world: World,
    private readonly parts: ReadonlyMap<bigint, ColliderHandle[]>,
    initial?: Discovery,
    order?: ReadonlyMap<BodyHandle, readonly bigint[]>,
    private readonly awake?: AwakeOrder,
    private readonly sensors?: SpatialParents,
    private readonly launches?: Map<ColliderHandle, Aabb>
  ) {
    this.state = initial ??
      world.solver.box3D?.discovery ?? { trees: [empty(), empty(), empty()], moves: [] };
    this.trees = this.state.trees.map((tree, i) => {
      for (const [id, n] of tree.nodes)
        if (n.collider) this.leaves.set(n.collider, { tree: i, id });
      return new ProxyTree(tree, world.dims === 2);
    });
    this.state.moves.forEach((h, i) => this.moves.set(h, i));
    for (const handles of parts.values()) this.attach(handles);
    if (order !== undefined) {
      const invalid = () => new RangeError('invalid Box body shape order');
      if (!(order instanceof Map)) throw invalid();
      let owners = 0;
      for (const [body, lists] of this.members) {
        if (lists.size < 2) continue;
        const ids = order.get(body);
        if (!Array.isArray(ids) || ids.length !== lists.size || new Set(ids).size !== ids.length)
          throw invalid();
        const ordered = new Set<ColliderHandle[]>();
        for (const id of [...ids].reverse()) {
          const handles = parts.get(id);
          if (!handles || !lists.has(handles)) throw invalid();
          ordered.add(handles);
        }
        this.members.set(body, ordered);
        owners++;
      }
      if (owners !== order.size) throw invalid();
    }
  }
  /** Each native shape can bind more than one PhysJS child. Preserve the
   * attachment order of the groups independently of proxy lifetime. */
  bodyShapes() {
    const ids = new Map([...this.parts].map(([id, list]) => [list, id]));
    const order = new Map<BodyHandle, readonly bigint[]>();
    for (const [body, lists] of this.members)
      if (lists.size > 1)
        order.set(
          body,
          [...lists].reverse().map((list) => ids.get(list)!)
        );
    return order;
  }
  private bodyOrder(bodies: Iterable<BodyHandle>) {
    if (!this.awake) return bodies;
    const ordered = new Set(this.awake.order);
    // Unbound bodies supplied by callers retain their relative order.
    for (const body of bodies) ordered.add(body);
    return ordered;
  }
  movingShapes(starts: Iterable<ColliderHandle>) {
    const sources = new Map<BodyHandle, Set<ColliderHandle>>();
    for (const h of starts) {
      const body = this.world.colliders.byHandle.get(h)!.body;
      const list = sources.get(body) ?? new Set<ColliderHandle>();
      list.add(h);
      sources.set(body, list);
    }
    const result: ColliderHandle[] = [];
    for (const body of this.bodyOrder(sources.keys())) {
      const remaining = sources.get(body);
      if (!remaining) continue;
      for (const handles of [...(this.members.get(body) ?? [])].reverse())
        for (const h of handles) if (remaining.delete(h)) result.push(h);
      // A caller-supplied world can contain unbound shapes.
      for (const h of remaining) result.push(h);
    }
    return result;
  }
  /** Positive groups must resolve duplicate queries with the leaf ID, not
   * the ordinal of the shape command. Branches share this same free list. */
  proxy(h: ColliderHandle) {
    const leaf = this.leaves.get(h);
    if (!leaf) return undefined;
    return {
      order: leaf.id,
      moved: this.moves.has(h),
      bounds: this.trees[leaf.tree]!.tree.nodes.get(leaf.id)!.bounds,
    };
  }
  /** A compound's own tree is in authored coordinates. Transform the
   * complete moving proxy into that frame, retaining its padding. */
  childQuery(parent: ColliderHandle, visitor: Aabb) {
    const body = this.world.colliders.byHandle.get(parent)!.body;
    const { position, rotation } = getBoxBodyPose(this.world, body, this.sensors!.frames);
    const pose = makePose(position, rotation);
    return transformedBox(visitor, pointToLocal(pose, [0, 0, 0]), pose.inverse, 0);
  }
  moved(h: ColliderHandle) {
    return this.moves.has(this.owners.get(h) ?? h);
  }
  private buffer(h: ColliderHandle) {
    if (!this.moves.has(h)) this.moves.set(h, this.state.moves.push(h) - 1);
  }
  private release(h: ColliderHandle) {
    this.launches?.delete(h);
    const leaf = this.leaves.get(h);
    if (!leaf) return;
    this.trees[leaf.tree]!.drop(leaf.id);
    this.leaves.delete(h);
    const pos = this.moves.get(h);
    if (pos !== undefined) {
      this.moves.delete(h);
      const tail = this.state.moves.pop()!;
      if (pos < this.state.moves.length) {
        this.state.moves[pos] = tail;
        this.moves.set(tail, pos);
      }
    }
  }
  private update(
    handles: ColliderHandle[],
    move: 'insert' | 'shift' | 'integrate',
    invokeContacts = true
  ) {
    const h = handles[0]!,
      c = this.world.colliders.byHandle.get(h)!;
    const leaf = this.leaves.get(h);
    if (!isBodyEnabled(this.world, c.body) || c.enabled === false) {
      this.release(h);
      return;
    }
    const kind = getBodyType(this.world, c.body);
    const type = kind === 'static' ? 0 : kind === 'dynamic' ? 2 : 1;
    const tree = this.trees[type]!;
    if (move !== 'integrate') this.launches?.delete(h);
    const box = this.shapeBox(handles);
    if (
      leaf &&
      leaf.tree === type &&
      move !== 'insert' &&
      containsBox(tree.tree.nodes.get(leaf.id)!.bounds, box)
    )
      return;
    // Newly inserted static shapes use a second speculative margin.
    // SetTransform uses the shape's own margin when the old proxy no longer fits.
    const fixed = type === 0 && move !== 'shift';
    const margin = fixed
      ? 0.02
      : handles.length > 1 || this.sensors?.filters.get(h)?.compound
        ? 0.05
        : boxPadding(c);
    const fat = pad(box, margin, this.world.dims === 2);
    if (!leaf || leaf.tree !== type || move === 'insert') {
      if (leaf) this.release(h);
      this.leaves.set(h, { tree: type, id: tree.add(h, fat) });
    } else if (move === 'shift') tree.move(leaf.id, fat);
    else tree.enlarge(leaf.id, fat);
    if (type !== 0 || invokeContacts) this.buffer(h);
  }
  attach(handles: ColliderHandle[], invokeContacts = true) {
    const h = handles[0]!,
      body = this.world.colliders.byHandle.get(h)!.body;
    for (const part of handles) this.owners.set(part, h);
    const list = this.members.get(body) ?? new Set();
    list.add(handles);
    this.members.set(body, list);
    if (!this.leaves.has(h)) this.update(handles, 'insert', invokeContacts);
  }
  detach(handles: ColliderHandle[], preserveOrder = false) {
    const h = handles[0]!,
      body = this.world.colliders.byHandle.get(h)!.body;
    for (const part of handles) this.owners.delete(part);
    this.release(h);
    if (!preserveOrder) this.members.get(body)?.delete(handles);
  }
  body(body: BodyHandle, action: 'destroy' | 'shift' | 'insert') {
    const list = this.members.get(body);
    if (!list) return;
    for (const handles of [...list].reverse()) {
      if (action === 'destroy') this.detach(handles);
      else this.update(handles, action);
    }
    if (action === 'destroy') this.members.delete(body);
  }
  prepare() {
    this.awake?.refresh();
    for (const b of this.world.solver.box3D?.rediscover?.keys() ?? [])
      for (const list of [...(this.members.get(b) ?? [])].reverse())
        if (this.leaves.has(list[0]!)) this.buffer(list[0]!);
  }
  /** Each move contributes dynamic, static and kinematic targets in that order.
   * For like shapes the target becomes endpoint A. Resolve each pair once,
   * including the single-contact case where no tree traversal order is needed. */
  sort(pairs: Pair[], callbacks = false) {
    const order = new Map<ColliderHandle, number>();
    const reversed = new Set<Pair>();
    const ranks = new Map<Pair, number>();
    // Callbacks see the raw target traversal. Accepted pairs are
    // prepended to the source list and allocated in reverse order.
    if (pairs.length > 1) {
      if (callbacks) for (const i of [1, 0, 2]) this.trees[i]!.sweepRanks(order);
      else for (const i of [2, 0, 1]) this.trees[i]!.ranks(order);
    }
    for (const pair of pairs) {
      const { colliderA: x, colliderB: y } = pair;
      const a = this.owners.get(x) ?? x,
        b = this.owners.get(y) ?? y;
      const left = this.leaves.get(a),
        right = this.leaves.get(b);
      const first = this.moves.get(a),
        second = this.moves.get(b);
      if (!left || !right || (first === undefined && second === undefined)) continue;
      const fromLeft =
        second === undefined ||
        (first !== undefined && left.tree === 2 && (right.tree !== 2 || left.id < right.id));
      if (fromLeft) reversed.add(pair);
      if (pairs.length > 1) {
        const index = fromLeft ? first! : second;
        const target = fromLeft ? b : a;
        ranks.set(pair, index * order.size + order.get(target)!);
      }
    }
    if (pairs.length > 1) {
      const rank = (p: Pair) => {
        const f = this.sensors?.filters.get(reversed.has(p) ? p.colliderB : p.colliderA);
        return f?.childBounds ? f.childOrder! : 0;
      };
      // Equal parent ranks still have an inner tree traversal. Allocation
      // reverses the complete per-source list, including sibling leaves.
      pairs.sort(
        (a, b) =>
          (ranks.get(a) ?? Infinity) - (ranks.get(b) ?? Infinity) ||
          (callbacks ? 1 : -1) * (rank(a) - rank(b))
      );
    }
    return reversed;
  }
  private completeDiscovery() {
    // Planar images retain moved flags directly in the tree. Spatial
    // images also have a queue that feeds this frame's contact pass.
    if (this.moves.size || this.world.dims === 2) {
      this.trees[1]!.rebuild();
      this.trees[2]!.rebuild();
      this.moves.clear();
      this.state.moves.length = 0;
    }
  }
  private shapeBox(handles: readonly ColliderHandle[]) {
    const launch = this.launches?.get(handles[0]!);
    if (launch) return launch;
    return this.sensors
      ? spatialSensorBounds(this.world, handles, this.sensors)
      : compoundEventBounds(this.world, handles, this.world.dims === 2 ? Math.fround(0.02) : 0.02);
  }
  private arrivalBox(handles: readonly ColliderHandle[]) {
    return this.sensors
      ? spatialSensorBounds(this.world, handles, this.sensors, 0)
      : pad(compoundEventBounds(this.world, handles, 0), 0, true);
  }
  /** A convex source begins with its last recorded shape box. Its arrival
   * box is tight, including when it will later be clipped by an impact. */
  sourceBox(h: ColliderHandle, end: boolean) {
    if (!this.launches) return;
    return end ? this.arrivalBox([h]) : this.shapeBox([h]);
  }
  /** The sweep closure has captured the previous launch boxes. Ordinary
   * motion, transform edits and clipped sweeps all restore padding. */
  beginMotion() {
    this.launches?.clear();
  }
  freeArrival(body: BodyHandle) {
    if (!this.launches) return;
    for (const handles of this.members.get(body) ?? [])
      if (this.leaves.has(handles[0]!)) this.launches.set(handles[0]!, this.arrivalBox(handles));
  }
  /** Sensors query the final shape bounds against the three fat trees. */
  *sensorTargets(handles: readonly ColliderHandle[]) {
    const box = this.shapeBox(handles);
    for (const tree of this.trees) yield* tree.query(box);
  }
  /** A native custom filter sees an outer proxy even when all its children miss.
   * Keep this read-only view separate from geometric bounds and sensor slots. */
  sweepFilterIndex(bullets: boolean) {
    const index = createDynamicTree<ColliderHandle>();
    for (const handles of this.parts.values()) {
      const h = handles[0]!,
        leaf = this.leaves.get(h);
      if (!leaf || (!bullets && leaf.tree !== 0)) continue;
      const c = this.world.colliders.byHandle.get(h)!;
      if (this.world.solver.bodyOptions?.get(c.body)?.ccdEnabled) continue;
      let bounds = this.trees[leaf.tree]!.tree.nodes.get(leaf.id)!.bounds;
      // Ordinary bodies have already reached their final pose before
      // bullets run. Preview the same enlargement as finish() below.
      if (leaf.tree !== 0) {
        const planar = this.world.dims === 2;
        const moved = this.shapeBox(handles);
        if (!containsBox(bounds, moved)) bounds = pad(moved, boxPadding(c), planar);
      }
      index.upsert(h, bounds);
    }
    return index;
  }
  sweepOwner(h: ColliderHandle) {
    return this.owners.get(h) ?? h;
  }
  /** Native CCD queries static, kinematic, then dynamic targets. */
  sweepOrder() {
    // Rebuild after discrete contacts and before the bullet pass.
    this.completeDiscovery();
    const ranks = new Map<ColliderHandle, number>();
    for (const tree of this.trees) tree.sweepRanks(ranks);
    return (h: ColliderHandle) => ranks.get(this.owners.get(h) ?? h) ?? Infinity;
  }
  finish() {
    this.awake?.refresh();
    this.completeDiscovery();
    for (const body of this.bodyOrder(this.members.keys())) {
      const lists = this.members.get(body);
      if (!lists || getBodyType(this.world, body) === 'static') continue;
      for (const handles of [...lists].reverse()) this.update(handles, 'integrate');
    }
    if (this.world.solver.box3D) this.world.solver.box3D.discovery = this.state;
  }
}
