/** Exact Box masks live alongside the PhysJS world. A 32-bit projection can
 * reject candidates early, but only full-width tests decide whether they interact. */
import type {
  Aabb,
  BodyHandle,
  ColliderHandle,
  ColliderRecord,
  ContactManifold,
  InteractionGroups,
  World,
} from '@danielsimonjr/physjs-core';
import type { QueryFilter } from './collision/queries';
import { groupsEqual } from './collision/broadphase';
import { setCollisionGroups } from './world/colliders';
import type { Payload } from './box-recording';

/** Category and mask bits for a Box query. */
export interface BoxQueryFilter {
  readonly categoryBits: bigint;
  readonly maskBits: bigint;
}

/** Collision bits, group override and custom filter flag for a shape. */
export interface BoxShapeFilter extends BoxQueryFilter {
  readonly groupIndex: number;
  readonly enableCustomFiltering: boolean;
  /** Box3D leaf category retained by a nonregenerating edit until proxy recreation. */
  readonly proxyCategoryBits?: bigint;
  /** Unavailable for hand-authored bindings without native shape slots. */
  readonly shapeId?: bigint;
  /** Local outer box of a Box3D hull, mesh, height field or compound.
   * Stored on the first part for directed sensors, sweeps and ordered compound contacts. */
  readonly sensorBounds?: Aabb;
  /** Part of a single Box3D compound. Its triangle children use a different CCD core. */
  readonly compound?: boolean;
  /** Zero-based Box3D child ordinal, omitted outside compounds or on older bindings. */
  readonly childIndex?: number;
  /** Compound tree visit rank used for Box TOI refinement and solid contact admission. */
  readonly childOrder?: number;
  /** Local Box3D compound tree leaf on the first collider of each child.
   * Used for ordered solid contact admission. */
  readonly childBounds?: Aabb;
  /** Standalone mesh face, distinguished from a height cell during Box TOI refinement. */
  readonly meshFace?: true;
  /** Box3D mesh triangle or height-field face, including any hole offsets. */
  readonly triangleIndex?: number;
}

/** Shape identity and filter data supplied to a custom contact filter. */
export interface BoxFilterShape extends BoxShapeFilter {
  readonly collider: ColliderHandle;
  readonly body: BodyHandle;
  readonly sensor: boolean;
  /** One-based recorded step for a new solid pair in Box contact callback mode.
   * Continues across retained checkpoints, starts at one after a native image. */
  readonly contactFrame?: number;
  /** Set only for a target-first, shape-level native sweep decision. */
  readonly sweep?: true;
  /** Frame-end sensor query. A is the sensor and B the prospective visitor. */
  readonly sensorQuery?: true;
}

/** A pure decision on an otherwise eligible contact, sensor or CCD pair. */
export type BoxCustomFilter = (a: BoxFilterShape, b: BoxFilterShape) => boolean;

const full = 0xffffffffffffffffn;
const check = (x: bigint) => typeof x === 'bigint' && x >= 0n && x <= full;
const fold = (x: bigint) => Number((x | (x >> 32n)) & 0xffffffffn);
type Filters = ReadonlyMap<ColliderHandle, BoxShapeFilter>;

/** Decode the two bit fields and group index from the payload. */
export function readBoxFilter(r: Payload) {
  return { categoryBits: r.id(), maskBits: r.id(), groupIndex: r.int() };
}

/** All positive groups share a candidate bit so that even disjoint native
 * masks can meet. The exact signed group is tested before solving. */
export function projected(f: BoxQueryFilter & { groupIndex?: number }): InteractionGroups {
  const group = (f.groupIndex ?? 0) > 0 ? 0x80000000 : 0;
  return {
    membership: (fold(f.categoryBits) | group) >>> 0,
    filter: (fold(f.maskBits) | group) >>> 0,
  };
}

/** Check a shape binding before use by replay or a native query capture. */
export function checkedBoxShape(world: World, h: ColliderHandle, f: BoxShapeFilter) {
  function invalidIndex(index: number) {
    return world.dims !== 3 || !Number.isInteger(index) || index < 0 || index > 0x7fffffff;
  }
  const c = world.colliders.byHandle.get(h);
  function invalidBox(box: Aabb) {
    return (
      !box ||
      world.dims !== 3 ||
      !Array.isArray(box.min) ||
      !Array.isArray(box.max) ||
      box.min.length !== 3 ||
      box.max.length !== 3 ||
      ![0, 1, 2].every(
        (i) =>
          Number.isFinite(box.min[i]) && Number.isFinite(box.max[i]) && box.min[i]! <= box.max[i]!
      )
    );
  }
  if (
    f.sensorBounds !== undefined &&
    (invalidBox(f.sensorBounds) ||
      (!f.compound && c?.shape.type !== 'triangle' && c?.shape.type !== 'convexPolyhedron'))
  )
    throw new RangeError('invalid Box sensor bounds');
  if (f.childBounds !== undefined && (invalidBox(f.childBounds) || f.childOrder === undefined))
    throw new RangeError('invalid Box compound contact bounds');
  if (
    !c ||
    !check(f.categoryBits) ||
    (f.proxyCategoryBits !== undefined && (world.dims !== 3 || !check(f.proxyCategoryBits))) ||
    !check(f.maskBits) ||
    !Number.isInteger(f.groupIndex) ||
    f.groupIndex < -0x80000000 ||
    f.groupIndex > 0x7fffffff ||
    typeof f.enableCustomFiltering !== 'boolean' ||
    (f.compound !== undefined && (world.dims !== 3 || typeof f.compound !== 'boolean')) ||
    (f.childIndex !== undefined && (!f.compound || invalidIndex(f.childIndex))) ||
    (f.childOrder !== undefined && (f.childIndex === undefined || invalidIndex(f.childOrder))) ||
    (f.meshFace !== undefined &&
      (f.meshFace !== true || f.compound || f.triangleIndex === undefined)) ||
    (f.triangleIndex !== undefined &&
      (c.shape.type !== 'triangle' || invalidIndex(f.triangleIndex))) ||
    (f.shapeId !== undefined && (!check(f.shapeId) || !f.shapeId))
  )
    throw new RangeError('invalid Box shape filter binding');
  return c;
}

/** Associate recorded shape filters with their live collider handles. */
export function bindBoxFilters(
  world: World,
  parts: ReadonlyMap<bigint, ColliderHandle[]>,
  initial?: Filters
) {
  const filters = structuredClone(new Map(initial));
  for (const [h, f] of filters) {
    const c = checkedBoxShape(world, h, f);
    const p = projected(f);
    if (!groupsEqual(c.collisionGroups, p)) setCollisionGroups(world, h, p);
  }
  for (const [shapeId, handles] of parts) {
    if (!check(shapeId) || !shapeId) throw new RangeError('invalid native shape ID');
    const compoundBounds = filters.get(handles[0]!)?.childBounds !== undefined;
    let previousChild = -1,
      previousTriangle = -1;
    const order =
      filters.get(handles[0]!)?.childOrder === undefined ? undefined : new Set<number>();
    let previousRank: number | undefined;
    for (const h of handles) {
      const f = filters.get(h) ?? ordinary(world.colliders.byHandle.get(h)!);
      if (f.sensorBounds && h !== handles[0])
        throw new RangeError('unexpected Box sensor bounds on child');
      if (f.shapeId !== undefined && f.shapeId !== shapeId)
        throw new RangeError('mismatched Box shape filter ID');
      if ((f.childOrder === undefined) !== (order === undefined))
        throw new RangeError('incomplete Box compound tree order');
      if (f.childIndex !== undefined || f.triangleIndex !== undefined) {
        // Shape parts follow native child and face order. Missing height-field
        // triangles are holes, so triangle numbering need not be contiguous.
        const child = f.childIndex ?? -1;
        const triangle = f.triangleIndex ?? -1;
        if ((f.childBounds !== undefined) !== (compoundBounds && child !== previousChild))
          throw new RangeError('incomplete Box compound contact bounds');
        if (child < previousChild || (child === previousChild && triangle <= previousTriangle))
          throw new RangeError('invalid Box query part order');
        if (order && f.childOrder !== undefined) {
          if (child === previousChild && previousRank !== f.childOrder)
            throw new RangeError('inconsistent Box compound tree order');
          order.add(f.childOrder);
          previousRank = f.childOrder;
        }
        previousChild = child;
        previousTriangle = triangle;
      }
      if (f.shapeId === undefined) filters.set(h, { ...f, shapeId });
    }
    if (
      order &&
      (order.size !== previousChild + 1 || [...order].some((rank) => rank >= order.size))
    )
      throw new RangeError('invalid Box compound tree order');
  }
  return filters;
}

/** Derive a Box filter from the collision groups of a PhysJS collider. */
export function ordinary(c: ColliderRecord): BoxShapeFilter {
  const groups = c.collisionGroups;
  return {
    categoryBits: groups ? BigInt(groups.membership) : full,
    maskBits: groups ? BigInt(groups.filter) : full,
    groupIndex: groups?.groupIndex ?? 0,
    enableCustomFiltering: false,
  };
}

function matches(a: BoxQueryFilter, b: BoxQueryFilter) {
  return !!(a.categoryBits & b.maskBits) && !!(b.categoryBits & a.maskBits);
}

/** A rebuilt proxy receives the shape's most recent category. */
export function refreshBoxProxy(filters: Map<ColliderHandle, BoxShapeFilter>, h: ColliderHandle) {
  const filter = filters.get(h);
  if (filter?.proxyCategoryBits === undefined) return;
  const { proxyCategoryBits: _, ...current } = filter;
  filters.set(h, current);
}

// Local bounds belong to the checkpoint. Keep their arrays out of host callbacks.
function hostFilter(filter: BoxShapeFilter) {
  if (!filter.sensorBounds && !filter.childBounds && filter.proxyCategoryBits === undefined)
    return filter;
  const { sensorBounds: _, childBounds: _bounds, proxyCategoryBits: _proxy, ...data } = filter;
  return data;
}

/** Pass as step's filter hook when advancing an imported world directly. */
export function boxContactFilter(world: World, filters: Filters, custom?: BoxCustomFilter) {
  if (custom !== undefined && typeof custom !== 'function')
    throw new TypeError('expected custom Box filter function');
  return ({ colliderA: a, colliderB: b }: Pick<ContactManifold, 'colliderA' | 'colliderB'>) => {
    const ca = world.colliders.byHandle.get(a)!,
      cb = world.colliders.byHandle.get(b)!;
    const fa = filters.get(a) ?? ordinary(ca);
    const fb = filters.get(b) ?? ordinary(cb);
    if (fa.groupIndex && fa.groupIndex === fb.groupIndex) {
      if (fa.groupIndex < 0) return false;
      // Native sensor trees query the sensor mask before group testing.
      if (
        (ca.sensor || cb.sensor) &&
        !(ca.sensor && fa.maskBits & (fb.proxyCategoryBits ?? fb.categoryBits)) &&
        !(cb.sensor && fb.maskBits & (fa.proxyCategoryBits ?? fa.categoryBits))
      )
        return false;
    } else if (!matches(fa, fb)) return false;
    if (!custom || !(fa.enableCustomFiltering || fb.enableCustomFiltering)) return true;
    const left = { ...hostFilter(fa), collider: a, body: ca.body, sensor: !!ca.sensor };
    const right = { ...hostFilter(fb), collider: b, body: cb.body, sensor: !!cb.sensor };
    const accept = cb.sensor && !ca.sensor ? custom(right, left) : custom(left, right);
    if (typeof accept !== 'boolean') throw new TypeError('custom Box filter must return a boolean');
    return accept;
  };
}

/** Native sweep and sensor queries visit a whole shape before testing its children. */
export function boxParentFilter(
  world: World,
  filters: Filters,
  custom: BoxCustomFilter | undefined,
  phase: 'sensorQuery' | 'sweep'
) {
  function parent({
    childOrder: _rank,
    childIndex: _child,
    triangleIndex: _face,
    meshFace: _mesh,
    ...shape
  }: BoxFilterShape) {
    return { ...shape, [phase]: true as const };
  }
  const accepts = boxContactFilter(
    world,
    filters,
    custom && ((a, b) => custom(parent(a), parent(b)))
  );
  if (phase === 'sweep') return accepts;
  return (pair: Parameters<typeof accepts>[0]) => {
    // The querying sensor's mask prunes a target before positive group
    // overrides. The reverse query may see a different set of candidates.
    const sensor = filters.get(pair.colliderA);
    const visitor = filters.get(pair.colliderB);
    return (
      !!(
        (sensor?.maskBits ?? full) & (visitor?.proxyCategoryBits ?? visitor?.categoryBits ?? full)
      ) && accepts(pair)
    );
  };
}

/** Queries use the two mask intersections without group overrides or host callbacks. */
export function boxQueryFilter(filters: Filters, query: BoxQueryFilter): QueryFilter {
  if (!check(query.categoryBits) || !check(query.maskBits))
    throw new RangeError('invalid Box query filter');
  return {
    groups: { membership: query.categoryBits, filter: query.maskBits },
    predicate: (h, c) => {
      const f = filters.get(h);
      return (
        (f?.proxyCategoryBits === undefined || !!(f.proxyCategoryBits & query.maskBits)) &&
        matches(f ?? ordinary(c), query)
      );
    },
  };
}
