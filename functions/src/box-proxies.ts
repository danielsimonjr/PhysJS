/** Box3D applies its tree mask to the *target* before testing a positive group.
 * Track this separately from collision masks, which are symmetric. */
import type { Aabb, ColliderHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import { colliderAabb } from './collision/broadphase';
import { aabbOverlap } from './collision/dynamic-tree';
import { getBodyType, isBodyEnabled } from './world/bodies';
import type { SpatialDiscovery } from './box-discovery';
import type { BoxSweepState } from './box-sensors';
import type { BoxShapeFilter } from './box-filters';

export interface BoxProxy {
  readonly order: number;
  readonly moved: boolean;
  readonly margin: number;
  readonly bounds: Aabb;
}
export interface BoxProxyState {
  /** Shape keys and pair entries use the recording's stored shape IDs. */
  readonly shapes: ReadonlyMap<bigint, BoxProxy>;
  /** Includes ungrouped leaves and internal nodes because they consume
   * proxy indices too. Absent on older command-order checkpoints. */
  readonly traversal?: Pick<BoxSweepState, 'dims' | 'discovery' | 'bodyShapes'>;
  readonly pairs: ReadonlyMap<bigint, ReadonlySet<bigint>>;
}

type Triple = [number, number, number];
type Pairs = Map<bigint, Set<bigint>>;
function insert(pairs: Pairs, a: bigint, b: bigint) {
  if (a > b) [a, b] = [b, a];
  let others = pairs.get(a);
  if (!others) pairs.set(a, (others = new Set()));
  others.add(b);
}
function has(pairs: BoxProxyState['pairs'], a: bigint, b: bigint) {
  return a < b ? !!pairs.get(a)?.has(b) : !!pairs.get(b)?.has(a);
}
/** Additional dynamic proxy margin for a Box shape. */
export function boxPadding(c: ColliderRecord) {
  const shape = c.shape;
  if (shape.type === 'sphere' || shape.type === 'circle')
    return Math.min(0.05, 0.125 * shape.radius);
  if (shape.type === 'capsule' || shape.type === 'capsule2d')
    return Math.min(0.05, 0.125 * (shape.radius + shape.halfHeight));
  if (
    shape.type === 'convexPolyhedron' ||
    shape.type === 'polygon' ||
    shape.type === 'roundedPolygon' ||
    shape.type === 'segment' ||
    shape.type === 'segment2d'
  )
    return Math.min(
      0.05,
      0.125 * shape.vertices.reduce((r, v) => Math.max(r, Math.hypot(...Array.from(v))), 0)
    );
  return 0.05;
}
function box(world: World, handles: readonly ColliderHandle[], margin: number): Aabb {
  const min: Triple = [Infinity, Infinity, Infinity],
    max: Triple = [-Infinity, -Infinity, -Infinity];
  for (const h of handles) {
    const b = colliderAabb(world, world.colliders.byHandle.get(h)!, margin);
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i]!, b.min[i]!);
      max[i] = Math.max(max[i]!, b.max[i]!);
    }
  }
  return { min, max };
}
/** Whether a retained native proxy contains a new speculative bound. */
export function containsBox(a: Aabb, b: Aabb) {
  return b.min.every((x, i) => x >= a.min[i]! - 1e-7 && b.max[i]! <= a.max[i]! + 1e-7);
}

interface Entry {
  id: bigint;
  proxy: BoxProxy;
  dynamic: boolean;
  category: bigint;
  moved: boolean;
  reset: boolean;
}

function discover(groups: Map<number, Entry[]>, prior: BoxProxyState['pairs']) {
  const found: Pairs = new Map();
  for (const group of groups.values()) {
    // Pairs with two nonzero categories are handled by the ordinary group test.
    const targets = group.filter((b) => b.category !== 0n);
    if (!targets.length || targets.length === group.length) continue;
    for (const a of group) {
      if (a.category) continue;
      for (const b of targets) {
        if ((!a.dynamic && !b.dynamic) || !aabbOverlap(a.proxy.bounds, b.proxy.bounds)) continue;
        const retained = !a.reset && !b.reset && has(prior, a.id, b.id);
        // Only A can find B. With two buffered proxies Box3D suppresses
        // duplicates, preferring a dynamic query and then the lower tree index.
        if (
          retained ||
          (a.moved && (!b.moved || (a.dynamic && (!b.dynamic || a.proxy.order < b.proxy.order))))
        )
          insert(found, a.id, b.id);
      }
    }
  }
  return found;
}

/** Follow the same tree as ordered constraints and sweeps when available.
 * Legacy checkpoints without a tree fall back to the old ordinal model. */
export function proxyDiscovery(
  world: World,
  parts: ReadonlyMap<bigint, readonly ColliderHandle[]>,
  filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  initial?: BoxProxyState
) {
  if (world.dims !== 3) throw new RangeError('proxy discovery requires a Box3D recording');
  let state: BoxProxyState = initial
    ? structuredClone(initial)
    : { shapes: new Map(), pairs: new Map() };
  let next = 0;
  for (const [id, p] of state.shapes) {
    if (
      !parts.has(id) ||
      !Number.isSafeInteger(p.order) ||
      p.order < 0 ||
      p.order > 0x3fffffff ||
      typeof p.moved !== 'boolean' ||
      !Number.isFinite(p.margin) ||
      p.margin < 0 ||
      p.bounds.min.length !== 3 ||
      p.bounds.max.length !== 3 ||
      !p.bounds.min.every(
        (x, i) => Number.isFinite(x) && Number.isFinite(p.bounds.max[i]) && x <= p.bounds.max[i]!
      )
    )
      throw new RangeError('invalid Box3D proxy');
    next = Math.max(p.order + 1, next);
  }
  for (const [a, ids] of state.pairs)
    for (const b of ids)
      if (!state.shapes.has(a) || !state.shapes.has(b) || b <= a)
        throw new RangeError('invalid Box3D pair');
  const changed = new Set<bigint>();
  function validate(discovery?: SpatialDiscovery) {
    if (!state.traversal) return;
    for (const [id, proxy] of state.shapes) {
      const leaf = discovery?.proxy(parts.get(id)![0]!);
      if (!leaf || leaf.order !== proxy.order || leaf.moved !== proxy.moved)
        throw new RangeError('inconsistent Box3D proxy binding');
    }
  }
  function refresh(discovery?: SpatialDiscovery) {
    const shapes = new Map<bigint, BoxProxy>(),
      groups = new Map<number, Entry[]>();
    for (const [id, handles] of parts) {
      const h = handles[0]!,
        c = world.colliders.byHandle.get(h)!;
      const filter = filters.get(h)!;
      if (
        c.sensor ||
        !isBodyEnabled(world, c.body) ||
        c.enabled === false ||
        filter.groupIndex <= 0
      )
        continue;
      const type = getBodyType(world, c.body);
      const old = state.shapes.get(id);
      const reset = !old || changed.has(id);
      // A static proxy starts with a second speculative margin. Its actual
      // shape margin applies only after SetTransform escapes that proxy.
      const margin =
        reset || type === 'static' ? (filter.compound ? 0.05 : boxPadding(c)) : old.margin;
      const leaf = discovery?.proxy(h);
      const enlarge = !leaf && (reset || !containsBox(old.bounds, box(world, handles, 0.02)));
      const moved = leaf?.moved ?? (enlarge || !!old?.moved);
      const proxy = leaf
        ? { ...leaf, margin }
        : {
            order: old?.order ?? next++,
            moved: false,
            margin,
            bounds: enlarge
              ? box(world, handles, 0.02 + (reset && type === 'static' ? 0.02 : margin))
              : old!.bounds,
          };
      shapes.set(id, proxy);
      let group = groups.get(filter.groupIndex);
      if (!group) groups.set(filter.groupIndex, (group = []));
      group.push({
        id,
        proxy,
        moved,
        reset,
        dynamic: type === 'dynamic',
        category: filter.proxyCategoryBits ?? filter.categoryBits,
      });
    }
    state = { shapes, pairs: discover(groups, state.pairs) };
    changed.clear();
  }
  function admits(a: ColliderHandle, b: ColliderHandle) {
    const fa = filters.get(a),
      fb = filters.get(b);
    if (
      !fa ||
      !fb ||
      fa.groupIndex <= 0 ||
      fa.groupIndex !== fb.groupIndex ||
      ((fa.proxyCategoryBits ?? fa.categoryBits) && (fb.proxyCategoryBits ?? fb.categoryBits)) ||
      world.colliders.byHandle.get(a)?.sensor ||
      world.colliders.byHandle.get(b)?.sensor
    )
      return true;
    if (fa.shapeId === undefined || fb.shapeId === undefined) return true;
    return has(state.pairs, fa.shapeId, fb.shapeId);
  }
  function checkpoint(discovery?: SpatialDiscovery, sweep?: BoxSweepState): BoxProxyState {
    if (!discovery) return state;
    const shapes = new Map<bigint, BoxProxy>();
    for (const [id, p] of state.shapes) {
      const h = parts.get(id)![0]!;
      shapes.set(id, { ...discovery.proxy(h)!, margin: p.margin });
    }
    return {
      shapes,
      pairs: state.pairs,
      traversal: {
        dims: 3,
        discovery: sweep?.discovery ?? structuredClone(discovery.state),
        bodyShapes: sweep?.bodyShapes ?? discovery.bodyShapes(),
      },
    };
  }
  return { validate, refresh, admits, changed, checkpoint };
}
