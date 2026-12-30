/** Native begin/end subscriptions belong to broadphase contacts. A contact
 * can survive several steps without a manifold or any reported overlap. */
import type {
  Aabb,
  BodyHandle,
  ColliderHandle,
  ContactManifold,
  ColliderRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { bodyPairKey } from './dynamics/box-topology';
import { isHalfSpace } from './collision/half-space';
import { eligiblePair, groupsMatch } from './collision/broadphase';
import { colliderProxy } from './collision/contacts';
import { aabbOverlap, createDynamicTree } from './collision/dynamic-tree';
import { pairKey } from './dynamics/solver';
import { activeCollider } from './world/handles';
import { getBodyType } from './world/bodies';
import { boxPadding, containsBox } from './box-proxies';
import { boxContactFilter, type BoxCustomFilter, type BoxShapeFilter } from './box-filters';
import type { SpatialDiscovery } from './box-discovery';
import { roundPair, checkedEmptyRoundPose, type EmptyRoundPose } from './box-round-recycling';
import { chainSupport, type EmptyChainPose } from './box-chain-recycling';
import { BoxSeparation, checkedContactMaterial, type BoxContactMaterial } from './box-recycle';
import type { BoxSurface } from './box-material';

type Pair = { readonly colliderA: ColliderHandle; readonly colliderB: ColliderHandle };
type Subscription = Pair & {
  readonly enabled: boolean;
  /** Discrete pre-solve eligibility sampled when allocating the native pair. */
  readonly preSolve?: boolean;
  /** Subscribed native manifold was active at this frame. Only stored with contact reports. */
  readonly touching?: boolean;
  /** Latched permission at creation and the last effective convex material. */
  readonly recycle?: boolean;
  readonly material?: BoxContactMaterial;
  /** Relative translation and both angles at the last empty chain clip. */
  readonly emptyChainPose?: EmptyChainPose;
  /** Relative translation and both rotations at the last empty ball clip. */
  readonly emptyRoundPose?: EmptyRoundPose;
  /** Position in the non-touching solver set, even after a veto. */
  readonly emptyChainIndex?: number;
};
type Triple = [number, number, number];

/** Contact lifetimes retained separately from the PhysJS touch and impulse
 * caches. Meshes are keyed by the first collider in each native child. */
export interface BoxContactState {
  /** Native padded proxy bounds, in world space. */
  readonly bounds: ReadonlyMap<ColliderHandle, Aabb>;
  /** Allocated contacts, including separated and unsubscribed pairs. */
  readonly pairs: readonly Subscription[];
  /** Total command steps consumed with allocation-time host filtering. */
  readonly filterFrame?: number;
  /** Solid proxy moves in a native image awaiting their first detection. */
  readonly filterMoves?: readonly ColliderHandle[];
  /** Box3D solver order that buffers integrated proxy moves for the next
   * allocation pass. Older checkpoints fall back to body binding order. */
  readonly awakeBodies?: readonly BodyHandle[];
  /** Resume separated convex pairs and effective Box3D patch materials. */
  readonly contactRecycling?: 'box';
}

function ordered(a: ColliderHandle, b: ColliderHandle): Pair {
  return a < b ? { colliderA: a, colliderB: b } : { colliderA: b, colliderB: a };
}

const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const opposite = axes.map((axis) => axis.map((v) => -v));

function emptyBounds(): { min: Triple; max: Triple } {
  return { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
}

// An enclosing rotated box can keep round objects paired for too long.
// Project the actual support along each world axis instead.
function include(
  world: World,
  c: ColliderRecord,
  box: { min: Triple; max: Triple },
  speculative = 0.02
) {
  const proxy = colliderProxy(world, c);
  const margin = speculative + proxy.radius;
  for (let k = 0; k < world.dims; k++) {
    box.min[k] = Math.min(box.min[k]!, proxy.support(opposite[k]!)[k]! - margin);
    box.max[k] = Math.max(box.max[k]!, proxy.support(axes[k]!)[k]! + margin);
  }
  if (world.dims === 2) box.min[2] = box.max[2] = 0;
}

/** Native compound images store a single outer bound. Project each
 * child separately to avoid subscribing all children in an empty gap. */
export function compoundEventBounds(
  world: World,
  handles: readonly ColliderHandle[],
  speculative = 0.02
) {
  const box = emptyBounds();
  for (const h of handles) include(world, world.colliders.byHandle.get(h)!, box, speculative);
  return box;
}

/** Private replay index. Neither broadphase ordering nor solver eligibility
 * in the simulated world is changed by enabling contact reports. */
export class BoxContactEvents {
  private leaders = new Map<ColliderHandle, ColliderHandle>();
  private bounds = new Map<ColliderHandle, Aabb>();
  private pairs = new Map<string, Subscription>();
  private wantsPreSolve?: (h: ColliderHandle) => boolean;
  private deferred = new Map<string, true>();
  readonly changed = new Set<ColliderHandle>();
  // Per-command proxy refresh may happen more than once between detections.
  private readonly staged = new Map<ColliderHandle, Aabb>();
  private members?: { next: number; size: number; byBody: Map<BodyHandle, ColliderHandle[]> };

  readonly separation?: BoxSeparation;
  readonly retainFilters: boolean;
  private bypass?: Set<ColliderHandle>;
  unmasked(h: ColliderHandle) {
    return this.bypass?.has(this.leader(h)) ?? false;
  }
  private filterFrame = 0;
  private filterMoves: Set<ColliderHandle> | undefined;

  constructor(
    private world: World,
    private parts: ReadonlyMap<bigint, readonly ColliderHandle[]>,
    private surfaces: ReadonlyMap<ColliderHandle, BoxSurface>,
    private accepts: (pair: Pair) => boolean,
    initial?: BoxContactState,
    private discovery?: SpatialDiscovery,
    private admission?: {
      filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>;
      custom: BoxCustomFilter | undefined;
      awakeBodies?: readonly BodyHandle[];
    },
    recycling = false,
    private readonly planarWakeList = false
  ) {
    this.retainFilters = !!admission && world.dims === 3;
    if (recycling)
      this.separation = new BoxSeparation(
        world,
        (key) => this.pairs.get(key)?.recycle,
        (pair) => this.key(pair),
        admission ? () => this.pairs.values() : undefined,
        (p) => this.isRound(p)
      );
    this.group();
    if (!initial) return;
    for (const [h, b] of initial.bounds) {
      const c = world.colliders.byHandle.get(h);
      if (
        !c ||
        c.sensor ||
        !activeCollider(world, c) ||
        this.leader(h) !== h ||
        b.min.length !== 3 ||
        b.max.length !== 3 ||
        ![0, 1, 2].every(
          (i) => Number.isFinite(b.min[i]) && Number.isFinite(b.max[i]) && b.min[i]! <= b.max[i]!
        )
      )
        throw new RangeError('invalid Box contact bounds');
      this.bounds.set(h, { min: [...b.min], max: [...b.max] });
    }
    this.filterFrame = initial.filterFrame ?? 0;
    if (initial.filterMoves !== undefined) {
      const moves = initial.filterMoves;
      if (
        !Array.isArray(moves) ||
        moves.some((h) => !this.bounds.has(h)) ||
        new Set(moves).size !== moves.length
      )
        throw new RangeError('invalid Box contact filter moves');
      this.filterMoves = new Set(moves);
    }
    const used = new Set<number>();
    for (const p of initial.pairs) {
      const { colliderA: a, colliderB: b, enabled } = p;
      if (
        !this.bounds.has(a) ||
        !this.bounds.has(b) ||
        a >= b ||
        typeof enabled !== 'boolean' ||
        (p.preSolve !== undefined && (!this.admission || typeof p.preSolve !== 'boolean')) ||
        (p.recycle !== undefined && (!recycling || typeof p.recycle !== 'boolean')) ||
        (p.material !== undefined && (!p.recycle || !p.material)) ||
        (p.touching !== undefined &&
          (typeof p.touching !== 'boolean' || (p.touching && !enabled))) ||
        world.colliders.byHandle.get(a)!.body === world.colliders.byHandle.get(b)!.body ||
        this.pairs.has(pairKey(p))
      )
        throw new RangeError('invalid Box contact subscription');
      const pair = { colliderA: a, colliderB: b };
      const key = pairKey(pair);
      this.pairs.set(key, this.subscribe(pair, enabled, p.recycle, p.preSolve));
      if (p.emptyChainIndex !== undefined) {
        const k = p.emptyChainIndex;
        if (
          !admission ||
          !recycling ||
          p.touching ||
          !chainSupport(world, p) ||
          !Number.isSafeInteger(k) ||
          k < 0 ||
          used.has(k)
        )
          throw new RangeError('invalid Box empty chain index');
        used.add(k);
        this.separation!.emptyOrder.set(key, k);
      }
      if (p.emptyChainPose !== undefined) {
        const t = p.emptyChainPose;
        if (
          !admission ||
          !p.recycle ||
          p.material ||
          p.touching ||
          !chainSupport(world, p) ||
          !Array.isArray(t) ||
          t.length !== 4 ||
          !Array.from(t).every(Number.isFinite) ||
          Math.abs(t[2]) > 2 * Math.PI ||
          Math.abs(t[3]) > 2 * Math.PI
        )
          throw new RangeError('invalid Box empty chain pose');
        this.separation!.empty.set(key, Object.freeze([t[0], t[1], t[2], t[3]] as const));
      }
      if (p.emptyRoundPose !== undefined) {
        if (!admission || !p.recycle || p.material || p.touching || !this.isRound(pair))
          throw new RangeError('invalid Box empty round pose');
        this.separation!.emptyRound.set(key, checkedEmptyRoundPose(p.emptyRoundPose));
      }
      if (p.material)
        this.separation!.materials.set(key, checkedContactMaterial(world, p.material));
    }
  }

  // A legacy checkpoint has only shape switches. Sample them once
  // before reading further commands. Sweeps keep using the live switches.
  bindPreSolve(wants: (h: ColliderHandle) => boolean) {
    if (!this.admission) return;
    this.wantsPreSolve = wants;
    for (const [key, p] of this.pairs)
      if (p.preSolve === undefined)
        this.pairs.set(key, { ...p, preSolve: wants(p.colliderA) || wants(p.colliderB) });
  }
  preSolve(pair: Pair) {
    return this.admission ? this.pairs.get(this.key(pair))?.preSolve : undefined;
  }
  private subscribe(
    pair: Pair,
    enabled: boolean,
    prior?: boolean,
    preSolve = this.wantsPreSolve &&
      (this.wantsPreSolve(pair.colliderA) || this.wantsPreSolve(pair.colliderB))
  ): Subscription {
    const sampled = { ...pair, enabled, ...(preSolve !== undefined && { preSolve }) };
    if (!this.separation) return sampled;
    const bodies = this.world.colliders.byHandle;
    const disabled = this.world.solver.freshContacts;
    const recycle =
      prior ??
      !(
        disabled?.has(bodies.get(pair.colliderA)!.body) ||
        disabled?.has(bodies.get(pair.colliderB)!.body)
      );
    return { ...sampled, recycle };
  }

  private group() {
    this.leaders.clear();
    for (const handles of this.parts.values()) {
      if (handles.length === 1) continue;
      const byChild = new Map<number, ColliderHandle>();
      for (const h of handles) {
        // Capsule and sphere children carry no ordinal and each own
        // their individual proxy. Only triangle soups share a key.
        if (this.world.colliders.byHandle.get(h)?.shape.type !== 'triangle') continue;
        const ordinal = this.surfaces.get(h)?.compoundChild?.ordinal ?? 0;
        if (!byChild.has(ordinal)) byChild.set(ordinal, h);
        this.leaders.set(h, byChild.get(ordinal)!);
      }
    }
  }
  private leader(h: ColliderHandle) {
    return this.leaders.get(h) ?? h;
  }
  key(p: Pair) {
    return pairKey(ordered(this.leader(p.colliderA), this.leader(p.colliderB)));
  }
  enabled(key: string) {
    return this.pairs.get(key)?.enabled;
  }
  private isRound(p: Pair) {
    return (
      !this.surfaces.get(p.colliderA)?.compoundChild &&
      !this.surfaces.get(p.colliderB)?.compoundChild &&
      roundPair(this.world, p)
    );
  }
  heldContact(contact: ContactManifold) {
    return (
      this.admission &&
      this.separation?.projected.has(contact) &&
      (chainSupport(this.world, contact) || this.isRound(contact))
    );
  }
  invalidate(h: ColliderHandle) {
    this.changed.add(h);
    this.staged.delete(this.leader(h));
  }
  /** Capture the pre-edit proxy. A new static starts with a second 2 cm
   * margin. Each later move uses its intrinsic margin only if the previous
   * box no longer contains the speculative bounds. Keep the established
   * contact itself until the next detection. */
  beforeTransform(body: BodyHandle) {
    // Build this index lazily. A level editor may move many different
    // static bodies before a single step.
    const { next, byHandle } = this.world.colliders;
    if (!this.members || this.members.next !== next || this.members.size !== byHandle.size) {
      this.group();
      const byBody = new Map<BodyHandle, ColliderHandle[]>();
      for (const [h, c] of byHandle) {
        const list = byBody.get(c.body) ?? [];
        list.push(h);
        byBody.set(c.body, list);
      }
      this.members = { next, size: byHandle.size, byBody };
    }
    const boxes = this.exactBounds(this.members.byBody.get(body) ?? []);
    for (const [h, box] of boxes) {
      const old = this.staged.get(h) ?? (this.changed.has(h) ? undefined : this.bounds.get(h));
      if (!old || !containsBox(old, box)) this.staged.set(h, this.expand(h, box, !old));
    }
  }
  private exactBounds(selection?: readonly ColliderHandle[]) {
    const exact = new Map<ColliderHandle, { min: Triple; max: Triple }>();
    const records = this.world.colliders.byHandle;
    for (const h of selection ?? records.keys()) {
      const c = records.get(h)!;
      if (c.sensor || !activeCollider(this.world, c) || isHalfSpace(c.shape)) continue;
      const owner = this.leader(h);
      let box = exact.get(owner);
      if (!box) {
        box = emptyBounds();
        exact.set(owner, box);
      }
      include(this.world, c, box);
    }
    return exact;
  }
  private expand(h: ColliderHandle, box: { min: Triple; max: Triple }, inserted: boolean) {
    const c = this.world.colliders.byHandle.get(h)!;
    const padding = inserted && getBodyType(this.world, c.body) === 'static' ? 0.02 : boxPadding(c);
    for (let k = 0; k < this.world.dims; k++) {
      box.min[k] = box.min[k]! - padding;
      box.max[k] = box.max[k]! + padding;
    }
    return box;
  }
  /** Index a compound once by its outer proxy. A mesh's triangles share
   * one leaf and one allocation, even when the contact crosses a seam. */
  private compoundTargets() {
    if (!this.retainFilters || !this.discovery) return;
    type Target = { owner: ColliderHandle; bounds: Aabb; children: Map<ColliderHandle, Aabb> };
    let targets: Map<ColliderHandle, Target> | undefined;
    const { filters } = this.admission!;
    for (const parts of this.parts.values()) {
      const owner = parts[0]!;
      if (!filters.get(owner)?.childBounds) continue;
      const proxy = this.discovery.proxy(owner);
      if (!proxy) continue;
      const children = new Map<ColliderHandle, Aabb>();
      const target = { owner, bounds: proxy.bounds, children };
      for (const h of parts) {
        const child = filters.get(h)?.childBounds;
        if (!child) continue;
        children.set(h, child);
        (targets ??= new Map()).set(h, target);
      }
    }
    return targets;
  }
  private gated(a: ColliderHandle, b: ColliderHandle) {
    return (
      this.admission &&
      (this.retainFilters ||
        this.admission.filters.get(a)?.enableCustomFiltering ||
        this.admission.filters.get(b)?.enableCustomFiltering) &&
      !this.world.colliders.byHandle.get(a)?.sensor &&
      !this.world.colliders.byHandle.get(b)?.sensor
    );
  }
  /** Explicitly keep or skip a native pair. Fall back to ordinary eligibility otherwise. */
  policy(a: ColliderHandle, b: ColliderHandle) {
    const key = this.key({ colliderA: a, colliderB: b });
    if (this.deferred.has(key)) return false;
    if (this.pairs.has(key)) return this.retainFilters ? ('resident' as const) : true;
    return this.gated(a, b) ? false : undefined;
  }
  /** Adopt trusted state from the world. Rebuilding hooks may change mesh
   * groups, so discard obsolete leaders before updating their proxies. */
  resume() {
    const graph = this.world.solver.box2D ?? this.world.solver.box3D;
    if (!graph?.allocated || graph.step !== this.world.steps) return;
    const { bounds, pairs } = graph.allocated;
    for (const [h, b] of bounds) {
      const owner = this.leader(h);
      if (owner === h) this.bounds.set(h, b);
      // Merging formerly separate proxies creates a new mesh allocation.
      // The old leader's padded bounds may still enclose every face.
      else this.changed.add(owner);
    }
    for (const p of pairs)
      if (this.bounds.has(p.colliderA) && this.bounds.has(p.colliderB))
        this.pairs.set(pairKey(p), { ...p, enabled: false });
  }
  private sortPlanar(fresh: Pair[]) {
    if (fresh.length < 2) return;
    const ids = new Map<ColliderHandle, number>();
    for (const [key, handles] of this.parts)
      for (const h of handles) ids.set(h, Number(key >> 32n));
    const id = (h: ColliderHandle) => ids.get(h) ?? h;
    fresh.sort((p, q) => {
      const a = id(p.colliderA),
        b = id(p.colliderB),
        c = id(q.colliderA),
        d = id(q.colliderB);
      return Math.min(a, b) - Math.min(c, d) || Math.max(a, b) - Math.max(c, d);
    });
  }
  /** Solver snapshots are independent of the event subscription policy. */
  allocation() {
    const graph = this.world.solver.box2D ?? this.world.solver.box3D;
    const old = graph?.allocated;
    const free = [...(old?.free ?? [])];
    let next = (old?.pairs.length ?? 0) + free.length;
    const kept = new Set<string>();
    const pairs = [];
    const released = [];
    for (const [i, p] of (old?.pairs ?? []).entries()) {
      const key = pairKey(p);
      if (this.pairs.has(key)) {
        kept.add(key);
        pairs.push(p.slot === undefined ? { ...p, slot: i } : p);
      } else released.push(p.slot ?? i);
    }
    // Every body keeps its newest contacts at the head of its list.
    // Keep surviving pairs in order, then append the new allocations.
    const fresh: Pair[] = [];
    for (const [key, { colliderA, colliderB }] of this.pairs)
      if (!kept.has(key)) fresh.push({ colliderA, colliderB });
    const reversed =
      fresh.length && this.world.dims === 3 ? this.discovery?.sort(fresh) : undefined;
    if (this.world.dims === 2) this.sortPlanar(fresh);
    // Broadphase insertions precede geometric separations.
    for (const p of fresh) {
      pairs.push({
        ...p,
        slot: free.pop() ?? next++,
        ...(reversed?.has(p) && { reversed: true as const }),
      });
    }
    for (const slot of released.sort((a, b) => a - b)) free.push(slot);
    return {
      bounds: this.bounds,
      ...(this.deferred.size && { deferred: this.deferred }),
      ...(free.length && { free }),
      pairs,
    };
  }
  checkpoint(active?: ReadonlyMap<string, unknown>): BoxContactState {
    const pairs =
      active || this.separation
        ? Array.from(this.pairs, ([key, p]) => {
            const material = this.separation?.materials.get(key);
            const emptyRoundPose = this.separation?.emptyRound.get(key);
            const emptyChainPose = this.separation?.empty.get(key);
            const emptyChainIndex = this.separation?.emptyOrder.get(key);
            return {
              ...p,
              ...(active && { touching: active.has(key) }),
              ...(material && { material }),
              ...(emptyChainPose && { emptyChainPose }),
              ...(emptyRoundPose && { emptyRoundPose }),
              ...(emptyChainIndex !== undefined && { emptyChainIndex }),
            };
          })
        : [...this.pairs.values()];
    return {
      bounds: this.bounds,
      pairs,
      ...(this.separation && { contactRecycling: 'box' as const }),
      ...(this.admission && { filterFrame: this.filterFrame }),
      ...(this.admission?.awakeBodies && { awakeBodies: [...this.admission.awakeBodies] }),
      ...(this.filterMoves && { filterMoves: [...this.filterMoves] }),
    };
  }

  // Sample at committed detection poses only. CCD trial worlds must never
  // allocate contacts in the persistent report history.
  refresh(requested: (h: ColliderHandle) => boolean, orderedStep = false) {
    this.group();
    const world = this.world,
      records = world.colliders.byHandle;
    const graph = orderedStep ? (world.solver.box2D ?? world.solver.box3D) : undefined;
    const ended = graph?.ended;
    this.separation?.surviving.clear();
    this.separation?.created.clear();
    const moved = this.filterMoves ?? new Set<ColliderHandle>();
    this.filterMoves = undefined;
    this.bypass?.clear();
    const candidates: Pair[] | undefined = this.admission ? [] : undefined;
    if (this.admission && !Number.isSafeInteger(++this.filterFrame))
      throw new RangeError('Box contact filter frame overflow');
    const deferred = new Map<string, true>();
    const tree = createDynamicTree<ColliderHandle>();
    const bounds = new Map<ColliderHandle, Aabb>(),
      pairs = new Map<string, Subscription>();
    const targets = this.compoundTargets();
    const connect = (h: ColliderHandle, other: ColliderHandle, admit = true) => {
      const c = records.get(h)!;
      const b = records.get(other)!;
      const pair = ordered(h, other);
      const key = pairKey(pair);
      const previous =
        this.changed.has(h) ||
        this.changed.has(other) ||
        ended?.has(key) ||
        ended?.has(bodyPairKey(c.body, b.body))
          ? undefined
          : this.pairs.get(key);
      if (!previous && !admit) return;
      if (
        !eligiblePair(
          world,
          c,
          b,
          undefined,
          previous && this.retainFilters
            ? 'resident'
            : orderedStep && world.dims === 3 && previous
              ? true
              : undefined
        ) ||
        (c.shape.type === 'segment2d' && b.shape.type === 'segment2d') ||
        (c.shape.type === 'triangle' && b.shape.type === 'triangle')
      )
        return;
      // DestroyJoint releases a constraint but does not buffer a move.
      // An existing contact remains valid. A previously suppressed pair
      // has to wait for one proxy to move or be explicitly queried.
      if (
        !previous &&
        !moved.has(h) &&
        !moved.has(other) &&
        (graph?.removed?.has(bodyPairKey(c.body, b.body)) || graph?.allocated?.deferred?.has(key))
      ) {
        deferred.set(key, true);
        return;
      }
      if (previous && this.retainFilters) {
        if (!groupsMatch(c.collisionGroups, b.collisionGroups)) {
          (this.bypass ??= new Set()).add(h);
          this.bypass.add(other);
        }
      } else if (!this.accepts(pair)) return;
      if (!previous && this.admission && world.dims === 2) this.separation?.created.add(key);
      if (candidates && !previous && this.gated(h, other)) {
        // Rejected candidates have no allocation. The absence of a
        // pair persists until at least one endpoint is queried again.
        if (moved.has(h) || moved.has(other)) candidates.push(pair);
        return;
      }
      if (previous?.recycle) this.separation?.surviving.add(key);
      pairs.set(key, previous ?? this.subscribe(pair, requested(h) || requested(other)));
    };
    for (const [h, box] of this.exactBounds()) {
      const compound = targets?.get(h);
      if (compound && compound.owner !== h) continue;
      const c = records.get(h)!;
      const staged = this.staged.get(h);
      const old = staged ?? (this.changed.has(h) ? undefined : this.bounds.get(h));
      const retain = old && containsBox(old, box);
      if (
        staged ||
        !retain ||
        graph?.rediscover?.has(c.body) ||
        (this.retainFilters && this.discovery?.moved(h))
      )
        moved.add(h);
      const fat = compound?.bounds ?? (retain ? old : this.expand(h, box, !old));
      if (compound) for (const part of compound.children.keys()) bounds.set(part, fat);
      else bounds.set(h, fat);
      for (const other of tree.query(fat)) {
        const peer = targets?.get(other);
        const target = compound ?? peer;
        if (!target) {
          connect(h, other);
          continue;
        }
        if (compound && peer) continue;
        const visitor = compound ? other : h;
        // New pairs query tight local leaves. Once admitted they survive
        // until the two outer proxies separate, even in gaps between leaves.
        const query = this.discovery!.moved(visitor)
          ? this.discovery!.childQuery(
              target.owner,
              this.discovery!.proxy(visitor)?.bounds ?? bounds.get(visitor)!
            )
          : undefined;
        for (const [part, leaf] of target.children) {
          // Box3D 0.1.0 descends into a compound only when it is the
          // target. A buffered static edit acting as the sole source
          // submits one pair using the initial child index (zero).
          const admit = query
            ? aabbOverlap(leaf, query)
            : part === target.owner && this.discovery!.moved(target.owner);
          connect(part, visitor, admit);
        }
      }
      tree.upsert(h, fat);
    }
    if (candidates?.length && this.admission) {
      const { filters, custom } = this.admission;
      const contactFrame = this.filterFrame;
      const accept = boxContactFilter(
        world,
        filters,
        custom && ((a, b) => custom({ ...a, contactFrame }, { ...b, contactFrame }))
      );
      const reversed = world.dims === 3 ? this.discovery?.sort(candidates, true) : undefined;
      const slot = (h: ColliderHandle) => Number((filters.get(h)?.shapeId ?? 0n) >> 32n);
      for (const p of candidates) {
        const { colliderA: a, colliderB: b } = p;
        const swap = world.dims === 3 ? reversed?.has(p) : slot(a) > slot(b);
        if (accept(swap ? { colliderA: b, colliderB: a } : p))
          pairs.set(pairKey(p), this.subscribe(p, requested(a) || requested(b)));
      }
    }
    this.deferred = deferred;
    this.bounds = bounds;
    if (this.planarWakeList) {
      // An invalidated and immediately re-created pair has a new
      // subscription object even when the two handles did not change.
      const survivors = new Map<string, Subscription>();
      for (const [key, previous] of this.pairs)
        if (pairs.get(key) === previous) survivors.set(key, previous);
      const fresh = Array.from(pairs.values()).filter((p) => !survivors.has(pairKey(p)));
      this.sortPlanar(fresh);
      for (const p of fresh) survivors.set(pairKey(p), p);
      this.pairs = survivors;
    } else this.pairs = pairs;
    this.separation?.prepare();
    this.changed.clear();
    this.staged.clear();
  }
}

/** Build the same contact lifetimes when subscription tracking is
 * off or an ordered step runs directly on a live world. */
export function orderedContacts(
  world: World,
  parts: ReadonlyMap<bigint, readonly ColliderHandle[]> = new Map(),
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface> = new Map(),
  accepts: (p: Pair) => boolean = () => true,
  discovery?: SpatialDiscovery
) {
  const contacts = new BoxContactEvents(world, parts, surfaces, accepts, undefined, discovery);
  contacts.resume();
  contacts.refresh(() => false, true);
  return contacts;
}
