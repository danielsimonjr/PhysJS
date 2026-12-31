/** Incremental, height-balanced bounding volume hierarchy. Leaves retain both
 * exact bounds and an enlarged proxy so small movements avoid reinsertion. */
import type { Aabb } from '@danielsimonjr/physjs-core';

type Triple = [number, number, number];
type Node<T> = Leaf<T> | Branch<T>;
interface Base<T> {
  box: Aabb;
  mask: number;
  height: number;
  parent: Branch<T> | undefined;
}
interface Leaf<T> extends Base<T> {
  id: T;
  exact: Aabb;
}
interface Branch<T> extends Base<T> {
  left: Node<T>;
  right: Node<T>;
}

/** Candidate reported by a spatial tree query. */
export interface TreeHit<T> {
  id: T;
  /** Earliest fraction along the supplied translation, in [0,1]. */
  fraction: number;
}

/** Spatial index for changing bounding boxes. */
export interface DynamicTree<T extends number = number> {
  readonly size: number;
  /** Add or replace a proxy. Returns true if it entered the tree or was reinserted. */
  upsert(id: T, box: Aabb, membership?: number): boolean;
  remove(id: T): boolean;
  /** Inclusive overlap with exact bounds, in ascending ID order. */
  query(box: Aabb, mask?: number): T[];
  /** All intersected boxes in fraction order. The translation is the full displacement. */
  cast(box: Aabb, translation: readonly number[], mask?: number): TreeHit<T>[];
  raycast(origin: readonly number[], translation: readonly number[], mask?: number): TreeHit<T>[];
  /**
   * Nearer-child-first ray traversal supporting finite or infinite maxDistance.
   * `visitor(id, entryDistance)` returns the updated upper-bound distance (`<= 0` stops).
   */
  visitRay(
    origin: readonly number[],
    direction: readonly number[],
    maxDistance: number,
    visitor: (id: T, entryDistance: number) => number,
    mask?: number
  ): void;
  /** Intersected leaf IDs in ascending order along a finite or infinite ray. */
  queryRay(
    origin: readonly number[],
    direction: readonly number[],
    maxDistance: number,
    mask?: number
  ): T[];
  /**
   * Nearer-child-first branch-and-bound nearest-point traversal.
   * `visitor(id, boxDistance)` returns the updated upper-bound distance.
   */
  visitNearest(
    point: readonly number[],
    visitor: (id: T, boxDistance: number) => number,
    mask?: number,
    tolerance?: number
  ): void;
  /** Rebuild the hierarchy from exact bounds and reset excess padding. */
  rebuild(): void;
  stats(): { height: number; nodes: number; areaRatio: number; maxBalance: number };
}

const all = 0xffffffff;
function validMask(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > all)
    throw new RangeError('expected a uint32 mask');
}
function triple(v: readonly number[]) {
  if (v.length !== 3 || !Number.isFinite(v[0]) || !Number.isFinite(v[1]) || !Number.isFinite(v[2]))
    throw new RangeError('expected three finite components');
}
function validate(box: Aabb) {
  triple(box.min);
  triple(box.max);
  for (let k = 0; k < 3; k++) if (box.min[k]! > box.max[k]!) throw new RangeError('inverted AABB');
}
function contains(a: Aabb, b: Aabb) {
  for (let k = 0; k < 3; k++) if (a.min[k]! > b.min[k]! || a.max[k]! < b.max[k]!) return false;
  return true;
}
/** Test whether two axis-aligned bounds overlap on all three axes. */
export function aabbOverlap(a: Aabb, b: Aabb) {
  for (let k = 0; k < 3; k++) if (a.min[k]! > b.max[k]! || a.max[k]! < b.min[k]!) return false;
  return true;
}
function merge(a: Aabb, b: Aabb): Aabb {
  const min: Triple = [0, 0, 0],
    max: Triple = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    min[k] = Math.min(a.min[k]!, b.min[k]!);
    max[k] = Math.max(a.max[k]!, b.max[k]!);
  }
  return { min, max };
}
function area(box: Aabb) {
  const x = box.max[0] - box.min[0],
    y = box.max[1] - box.min[1],
    z = box.max[2] - box.min[2];
  return x * y + x * z + y * z;
}
function fit<T>(n: Branch<T>) {
  n.box = merge(n.left.box, n.right.box);
  n.height = 1 + Math.max(n.left.height, n.right.height);
  n.mask = n.left.mask | n.right.mask;
  n.left.parent = n.right.parent = n;
  return n;
}
function branch<T>(left: Node<T>, right: Node<T>, parent?: Branch<T>): Branch<T> {
  return fit({ left, right, parent, height: 0, box: left.box, mask: 0 });
}

/** Promote the taller child, moving its shorter subtree to the lower level.
 * No key ordering is required between siblings in a spatial hierarchy. */
function balance<T>(n: Branch<T>): Branch<T> {
  const tall = n.left.height > n.right.height ? n.left : n.right;
  if (Math.abs(n.left.height - n.right.height) <= 1 || 'id' in tall) return fit(n);
  const promoteLeft = tall.left.height > tall.right.height;
  const move = promoteLeft ? tall.right : tall.left;
  if (n.left === tall) n.left = move;
  else n.right = move;
  tall.parent = n.parent;
  if (promoteLeft) tall.right = fit(n);
  else tall.left = fit(n);
  return fit(tall);
}

/** Fraction at which a translating box first enters a fixed box, using slabs. */
function entry(box: Aabb, d: readonly number[], fixed: Aabb) {
  let lo = 0,
    hi = 1;
  for (let k = 0; k < 3; k++) {
    const v = d[k]!,
      l = fixed.min[k]! - box.max[k]!,
      h = fixed.max[k]! - box.min[k]!;
    if (v === 0) {
      if (l > 0 || h < 0) return Infinity;
    } else {
      lo = Math.max(lo, (v > 0 ? l : h) / v);
      hi = Math.min(hi, (v > 0 ? h : l) / v);
      if (lo > hi) return Infinity;
    }
  }
  return lo;
}

/** Distance at which a ray (origin + t * direction, 0 <= t <= limit) enters `box`, or Infinity. */
function rayEntry(
  origin: readonly number[],
  direction: readonly number[],
  box: Aabb,
  limit: number
): number {
  let lo = 0;
  let hi = limit;
  for (let k = 0; k < 3; k++) {
    const o = origin[k]!;
    const d = direction[k]!;
    if (d === 0) {
      if (o < box.min[k]! || o > box.max[k]!) return Infinity;
    } else {
      const t1 = (box.min[k]! - o) / d;
      const t2 = (box.max[k]! - o) / d;
      lo = Math.max(lo, t1 < t2 ? t1 : t2);
      hi = Math.min(hi, t1 < t2 ? t2 : t1);
      if (lo > hi) return Infinity;
    }
  }
  return lo;
}

/** A miss is reported as Infinity, and Infinity <= Infinity, so reject non-finite entries. */
function rayHits(entry: number, limit: number): boolean {
  return entry <= limit && Number.isFinite(entry);
}

/** Euclidean distance from `point` to `box` (0 when inside). */
function pointBoxDistance(point: readonly number[], box: Aabb): number {
  const dx = Math.max(0, box.min[0]! - point[0]!, point[0]! - box.max[0]!);
  const dy = Math.max(0, box.min[1]! - point[1]!, point[1]! - box.max[1]!);
  const dz = Math.max(0, box.min[2]! - point[2]!, point[2]! - box.max[2]!);
  return Math.hypot(dx, dy, dz);
}

/** Create a dynamic AABB tree for world-space bounds. Use z=0 in the plane. */
export function createDynamicTree<T extends number = number>(padding = 0): DynamicTree<T> {
  if (!Number.isFinite(padding) || padding < 0) throw new RangeError('invalid tree padding');
  const leaves = new Map<T, Leaf<T>>();
  let root: Node<T> | undefined;

  function replacement(old: Node<T>, node: Node<T>, parent: Branch<T> | undefined) {
    node.parent = parent;
    if (!parent) root = node;
    else if (parent.left === old) parent.left = node;
    else parent.right = node;
  }
  function fix(start: Branch<T> | undefined) {
    let node = start;
    while (node) {
      const parent: Branch<T> | undefined = node.parent;
      const updated = balance(node);
      if (updated !== node) replacement(node, updated, parent);
      node = parent;
    }
  }
  function detach(node: Leaf<T>) {
    const parent = node.parent;
    if (!parent) {
      root = undefined;
      return;
    }
    const sibling = parent.left === node ? parent.right : parent.left;
    replacement(parent, sibling, parent.parent);
    node.parent = undefined;
    fix(parent.parent);
  }
  function insert(leaf: Leaf<T>) {
    if (!root) {
      root = leaf;
      return;
    }
    let sibling = root;
    const cost = (node: Node<T>) => area(merge(leaf.box, node.box)) - area(node.box);
    while ('left' in sibling) {
      const { left, right }: Branch<T> = sibling;
      const a = cost(left),
        b = cost(right);
      sibling = a < b || (a === b && left.height <= right.height) ? left : right;
    }
    const parent = sibling.parent;
    replacement(sibling, branch(sibling, leaf, parent), parent);
    fix(parent);
  }
  function padded(box: Aabb): Aabb {
    if (!padding) return box;
    return {
      min: box.min.map((x) => Math.max(-Number.MAX_VALUE, x - padding)) as Triple,
      max: box.max.map((x) => Math.min(Number.MAX_VALUE, x + padding)) as Triple,
    };
  }
  function upsert(id: T, box: Aabb, membership = all) {
    if (!Number.isSafeInteger(id)) throw new RangeError('invalid tree ID');
    validate(box);
    validMask(membership);
    const exact: Aabb = { min: [...box.min], max: [...box.max] };
    let leaf = leaves.get(id);
    if (leaf) {
      leaf.exact = exact;
      const changed = leaf.mask !== membership;
      leaf.mask = membership;
      if (contains(leaf.box, exact)) {
        if (changed) fix(leaf.parent);
        return false;
      }
      detach(leaf);
      leaf.box = padded(exact);
    } else {
      leaf = { id, box: padded(exact), exact, mask: membership, height: 0, parent: undefined };
      leaves.set(id, leaf);
    }
    insert(leaf);
    return true;
  }
  function remove(id: T) {
    const leaf = leaves.get(id);
    if (!leaf) return false;
    detach(leaf);
    return leaves.delete(id);
  }
  function visit(mask: number, inside: (box: Aabb) => boolean, take: (leaf: Leaf<T>) => void) {
    validMask(mask);
    if (!root) return;
    const stack = [root];
    while (stack.length) {
      const node = stack.pop()!;
      if (!(node.mask & mask)) continue;
      if ('id' in node) take(node);
      else if (inside(node.box)) stack.push(node.left, node.right);
    }
  }
  function query(box: Aabb, mask = all) {
    validate(box);
    const result: T[] = [];
    const inside = (b: Aabb) => aabbOverlap(box, b);
    visit(mask, inside, (leaf) => {
      if (inside(leaf.exact)) result.push(leaf.id);
    });
    return result.sort((a, b) => a - b);
  }
  function cast(box: Aabb, translation: readonly number[], mask = all) {
    validate(box);
    triple(translation);
    const hits: TreeHit<T>[] = [];
    visit(
      mask,
      (b) => entry(box, translation, b) <= 1,
      (leaf) => {
        const fraction = entry(box, translation, leaf.exact);
        if (fraction <= 1) hits.push({ id: leaf.id, fraction });
      }
    );
    return hits.sort((a, b) => a.fraction - b.fraction || a.id - b.id);
  }
  function raycast(origin: readonly number[], translation: readonly number[], mask = all) {
    triple(origin);
    const p = origin as Triple;
    return cast({ min: p, max: p }, translation, mask);
  }
  function visitRay(
    origin: readonly number[],
    direction: readonly number[],
    maxDistance: number,
    visitor: (id: T, entryDistance: number) => number,
    mask = all
  ) {
    triple(origin);
    triple(direction);
    if (Number.isNaN(maxDistance) || maxDistance < 0)
      throw new RangeError('expected nonnegative maxDistance');
    validMask(mask);
    if (!root) return;
    let limit = maxDistance;
    function walk(node: Node<T>) {
      if (!(node.mask & mask)) return;
      if ('id' in node) {
        const t = rayEntry(origin, direction, node.exact, limit);
        if (rayHits(t, limit)) {
          const next = visitor(node.id, t);
          if (next < limit) limit = next;
        }
        return;
      }
      const { left, right } = node;
      const dL = left.mask & mask ? rayEntry(origin, direction, left.box, limit) : Infinity;
      const dR = right.mask & mask ? rayEntry(origin, direction, right.box, limit) : Infinity;
      if (dL <= dR) {
        if (rayHits(dL, limit)) walk(left);
        if (rayHits(dR, limit)) walk(right);
      } else {
        if (rayHits(dR, limit)) walk(right);
        if (rayHits(dL, limit)) walk(left);
      }
    }
    if (rayHits(rayEntry(origin, direction, root.box, limit), limit)) walk(root);
  }
  function queryRay(
    origin: readonly number[],
    direction: readonly number[],
    maxDistance: number,
    mask = all
  ) {
    triple(origin);
    triple(direction);
    if (Number.isNaN(maxDistance) || maxDistance < 0)
      throw new RangeError('expected nonnegative maxDistance');
    const result: T[] = [];
    visit(
      mask,
      (b) => rayHits(rayEntry(origin, direction, b, maxDistance), maxDistance),
      (leaf) => {
        if (rayHits(rayEntry(origin, direction, leaf.exact, maxDistance), maxDistance))
          result.push(leaf.id);
      }
    );
    return result.sort((a, b) => a - b);
  }
  function visitNearest(
    point: readonly number[],
    visitor: (id: T, boxDistance: number) => number,
    mask = all,
    tolerance = 0
  ) {
    triple(point);
    validMask(mask);
    if (!root) return;
    let limit = Infinity;
    function walk(node: Node<T>, bound: number) {
      if (!(node.mask & mask) || bound > limit + tolerance) return;
      if ('id' in node) {
        const exactDist = pointBoxDistance(point, node.exact);
        if (exactDist <= limit + tolerance) {
          const next = visitor(node.id, exactDist);
          if (next < limit) limit = next;
        }
        return;
      }
      const { left, right } = node;
      const dL = left.mask & mask ? pointBoxDistance(point, left.box) : Infinity;
      const dR = right.mask & mask ? pointBoxDistance(point, right.box) : Infinity;
      if (dL <= dR) {
        if (dL <= limit + tolerance) walk(left, dL);
        if (dR <= limit + tolerance) walk(right, dR);
      } else {
        if (dR <= limit + tolerance) walk(right, dR);
        if (dL <= limit + tolerance) walk(left, dL);
      }
    }
    walk(root, pointBoxDistance(point, root.box));
  }
  function rebuild() {
    function build(items: Leaf<T>[]): Node<T> {
      if (items.length === 1) {
        const leaf = items[0]!;
        leaf.parent = undefined;
        leaf.box = padded(leaf.exact);
        return leaf;
      }
      const bounds = items.reduce((box, item) => merge(box, item.exact), items[0]!.exact);
      let axis = 0;
      for (let i = 1; i < 3; i++)
        if (bounds.max[i]! - bounds.min[i]! > bounds.max[axis]! - bounds.min[axis]!) axis = i;
      const mid = (leaf: Leaf<T>) => leaf.exact.min[axis]! / 2 + leaf.exact.max[axis]! / 2;
      items.sort((a, b) => mid(a) - mid(b) || a.id - b.id);
      const n = items.length >>> 1;
      return branch(build(items.slice(0, n)), build(items.slice(n)));
    }
    root = leaves.size ? build([...leaves.values()]) : undefined;
  }
  function stats() {
    const stack = root ? [root] : [];
    let total = 0,
      nodes = 0,
      maxBalance = 0;
    while (stack.length) {
      const node = stack.pop()!;
      total += area(node.box);
      nodes++;
      if ('left' in node) {
        maxBalance = Math.max(maxBalance, Math.abs(node.left.height - node.right.height));
        stack.push(node.left, node.right);
      }
    }
    const full = root ? area(root.box) : 0;
    return { height: root?.height ?? 0, nodes, areaRatio: full ? total / full : 0, maxBalance };
  }
  return {
    get size() {
      return leaves.size;
    },
    upsert,
    remove,
    query,
    cast,
    raycast,
    visitRay,
    queryRay,
    visitNearest,
    rebuild,
    stats,
  };
}
