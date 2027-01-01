[PhysJS Reference](../../index.md) / [Collision](index.md) / createDynamicTree

# createDynamicTree

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/dynamic-tree.ts:195`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/dynamic-tree.ts#L195)

**Usage**

```ts
createDynamicTree(padding?)
```

`createDynamicTree(padding?)` creates an incremental, height-balanced AABB tree (`DynamicTree`) that indexes changing world-frame bounds in metres, with an optional padding margin in metres around each leaf proxy.

## Import

```ts
import { createDynamicTree } from '@danielsimonjr/physjs';
```

## Details

- Generic factory: `T extends number` is the ID type and defaults to `number`. The return object exposes a `size` getter plus `upsert`, `remove`, `query`, `cast`, `raycast`, `visitRay`, `queryRay`, `visitNearest`, `rebuild` and `stats`.
- The optional `padding` is a margin in metres (default 0) added to every leaf proxy while the exact bounds are stored separately: an `upsert` whose exact bounds still fit inside the stored proxy returns `false` and keeps the proxy, so small movements avoid reinsertion. Padded proxy components clamp at ±Number.MAX_VALUE.
- Validation throws `RangeError`: `padding` must be finite and non-negative; `upsert` needs a safe-integer ID, three finite components per bound with `min` not exceeding `max` on every axis, and a uint32 `membership` (default `0xffffffff`); `query` and `cast` validate their boxes; `cast` and `raycast` need three finite components in every vector; every search needs a uint32 mask.
- `visitRay` and `queryRay` also need three finite components in `origin` and `direction`, and a `maxDistance` of 0 or more. `Infinity` is allowed. `visitNearest` needs three finite components in its point.
- `query(box, mask)` tests inclusive overlap against exact bounds only, never the padded proxies, and returns IDs in ascending order. Boundary contact counts as overlap.
- `cast(box, translation, mask)` sweeps the box over the full displacement and returns `{ id, fraction }` hits in `TreeHit` objects sorted by fraction and then ID. `fraction` is the slab-test entry fraction in [0, 1] against exact bounds, so it marks the first contact, at the near face of the leaf. A box that starts overlapping a leaf reports fraction 0. A box that first touches the near face of a leaf at the last instant of the displacement reports fraction 1. `raycast(origin, translation, mask)` is the degenerate case of a point box at `origin`.
- `visitRay(origin, direction, maxDistance, visitor, mask)` calls `visitor(id, entryDistance)` for the leaves whose exact bounds the ray enters. It visits the nearer branch first. `maxDistance` and `entryDistance` count lengths of `direction`, so they are in metres when `direction` is a unit vector. A return value below the current limit becomes the new limit. A negative return value stops the search.
- `queryRay(origin, direction, maxDistance, mask)` returns the IDs of all leaves that the same ray enters. The IDs are in ascending order, not in the order of distance.
- `visitNearest(point, visitor, mask, tolerance)` calls `visitor(id, boxDistance)` with the distance in metres from `point` to the exact bounds, or 0 inside them. It visits the nearer branch first and skips a box that is farther away than the limit plus `tolerance` (default 0). The limit starts at `Infinity`, and a smaller return value becomes the new limit. The calls are not fully sorted by distance.
- `rebuild()` rebuilds the hierarchy from the exact bounds by a median split along the widest axis and recomputes each proxy from exact bounds plus `padding`. For n leaves the rebuilt height is `Math.ceil(Math.log2(n))`; `maxBalance` is 0 when n is a power of two and stays at 1 or less otherwise.
- `stats()` returns `{ height, nodes, areaRatio, maxBalance }`; `nodes` counts leaves and branches (2n-1 for n leaves), and `areaRatio` is the dimensionless sum of all node proxy surface areas divided by the root surface area. The empty tree reports zeros for all four values. Incremental insertion and removal keep `maxBalance` at 1 or less.
- `upsert` copies the supplied bounds, so later mutation of the caller's arrays does not change the tree.
- The tree always uses three components. For planar data, use the same z bounds for all boxes, for example 0 and 0. A zero extent is allowed.
- The tree backs the `tree` broadphase: `createWorld({ solver: { broadphase: 'tree' } })`, which keeps its own internal tree with a padding of 0.05 m. A world with 8 or more colliders also uses such a tree for its live scene queries, for example `raycast`. Companion `aabbOverlap` is the inclusive pair test behind `query`.

### TypeScript signatures

```ts
function createDynamicTree<T extends number = number>(padding?: number): DynamicTree<T>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createDynamicTree } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a tree, store two proxies and query the exact bounds for overlap with a probe box.

**In[1]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
const inserted = tree.upsert(1, box(0, 0.5));
tree.upsert(2, box(10, 0.5));
const found = tree.query(box(0.4, 0.5));
assert.deepEqual(found, [1]);
assert.equal(tree.size, 2);
assert.equal(inserted, true);
console.log(inserted);
console.log(JSON.stringify(found));
console.log(tree.size);
```
**Out[1]=**
```text
true
[1]
2
```

Padding of 0.1 m keeps a 0.05 m movement inside the proxy (no reinsertion), while a 0.2 m movement reinserts the leaf.

**In[2]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree(0.1);
tree.upsert(1, box(0, 0.5));
const small = tree.upsert(1, box(0.05, 0.5));
const large = tree.upsert(1, box(0.2, 0.5));
assert.equal(small, false);
assert.equal(large, true);
console.log(small);
console.log(large);
```
**Out[2]=**
```text
false
true
```

### Scope

Lifecycle as a mutable index: removal clears the leaf, a second removal misses, and the emptied tree reports zero nodes.

**In[3]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
tree.upsert(3, box(0, 0.5));
const first = tree.remove(3);
const second = tree.remove(3);
assert.deepEqual([first, second], [true, false]);
console.log(first);
console.log(second);
const found = tree.query(box(0, 0.5));
assert.equal(found.length, 0);
assert.equal(tree.stats().nodes, 0);
console.log(JSON.stringify(found));
console.log(tree.stats().nodes);
```
**Out[3]=**
```text
true
false
[]
0
```

Standalone planar use: flat proxies with zero-extent z bounds at 0 serve a 2-D scene through the same three-component storage.

**In[4]:=**
```ts
const flat = (x, y, r) => ({ min: [x - r, y - r, 0], max: [x + r, y + r, 0] });
const tree = createDynamicTree();
for (let i = 0; i < 9; i++) tree.upsert(i, flat((i % 3) * 2, Math.floor(i / 3) * 2, 0.5));
const found = tree.query({ min: [0.5, 0, 0], max: [2.5, 0.5, 0] });
assert.deepEqual(found, [0, 1]);
console.log(JSON.stringify(found));
```
**Out[4]=**
```text
[0,1]
```

Search along a ray. `queryRay` sorts by ID and gives `[1, 2, 3]`, or `[2, 3]` within 4 m. `visitRay` visits the nearer branch first, so the entry distances here are 1.5, 3.5 and 5.5 m.

**In[5]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
tree.upsert(1, box(6, 0.5));
tree.upsert(2, box(2, 0.5));
tree.upsert(3, box(4, 0.5));
const all = tree.queryRay([0, 0, 0], [1, 0, 0], Infinity);
const near = tree.queryRay([0, 0, 0], [1, 0, 0], 4);
const visits = [];
tree.visitRay([0, 0, 0], [1, 0, 0], Infinity, (id, distance) => {
  visits.push([id, distance]);
  return Infinity;
});
assert.deepEqual([all, near], [[1, 2, 3], [2, 3]]);
assert.deepEqual(visits, [[2, 1.5], [3, 3.5], [1, 5.5]]);
console.log(all, near);
console.log(visits);
```
**Out[5]=**
```text
[1,2,3] [2,3]
[[2,1.5],[3,3.5],[1,5.5]]
```

### Properties and Relations

raycast is the point-box case of cast: both return TreeHit records in fraction order against exact bounds. The ray ends at x = 1.5, the near face of leaf 9, so leaf 9 reports fraction 1. The cast box starts on leaf 9, so leaf 9 reports fraction 0.

**In[6]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
tree.upsert(2, box(0.5, 0.5));
tree.upsert(9, box(2, 0.5));
const ray = tree.raycast([-1, 0, 0], [2.5, 0, 0]);
const swept = tree.cast(box(2, 0.5), [-2, 0, 0]);
assert.equal(-1 + 2.5 * ray[1].fraction, box(2, 0.5).min[0]);
assert.deepEqual(ray.map((hit) => hit.id), [2, 9]);
assert.ok(Math.abs(ray[0].fraction - 0.4) < 1e-6);
assert.ok(Math.abs(ray[1].fraction - 1) < 1e-6);
assert.deepEqual(swept.map((hit) => hit.id), [9, 2]);
assert.ok(Math.abs(swept[0].fraction) < 1e-6);
assert.ok(Math.abs(swept[1].fraction - 0.25) < 1e-6);
console.log(JSON.stringify(ray));
console.log(JSON.stringify(swept));
```
**Out[6]=**
```text
[{"id":2,"fraction":0.4},{"id":9,"fraction":1}]
[{"id":9,"fraction":0},{"id":2,"fraction":0.25}]
```

Find the nearest box with `visitNearest`: the visitor keeps the best leaf and returns its distance as the new limit. Box 4 is nearest, at 1.5 m. The search does not visit all 4 boxes.

**In[7]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
[8, -3, 5, 2].forEach((x, i) => tree.upsert(i + 1, box(x, 0.5)));
let best = { id: 0, distance: Infinity };
let visits = 0;
tree.visitNearest([0, 0, 0], (id, distance) => {
  visits += 1;
  if (distance < best.distance) best = { id, distance };
  return best.distance;
});
assert.deepEqual(best, { id: 4, distance: 1.5 });
assert.ok(visits < 4);
console.log(best);
```
**Out[7]=**
```text
{"id":4,"distance":1.5}
```

Incremental inserts hold maxBalance at 1 or less and 2n-1 nodes for n leaves; rebuild() resets the 32-leaf tree to a perfectly balanced median split of height ceil(log2 32) with maxBalance 0.

**In[8]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
for (let i = 0; i < 32; i++) tree.upsert(i, box(i, 0.5));
const before = tree.stats();
assert.equal(before.nodes, 2 * 32 - 1);
assert.ok(before.maxBalance <= 1);
console.log(before.nodes, before.maxBalance <= 1);
tree.rebuild();
const after = tree.stats();
assert.equal(after.height, Math.ceil(Math.log2(32)));
assert.equal(after.maxBalance, 0);
console.log(after.height, after.maxBalance);
```
**Out[8]=**
```text
63 true
5 0
```

The membership mask filters leaves by bitwise AND: a leaf with mask 0x1 answers only masks that include bit 0x1, and the default all-ones query mask passes every leaf with a non-zero membership.

**In[9]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
tree.upsert(1, box(0, 0.5), 0x1);
tree.upsert(2, box(3, 0.5), 0xfffffffe);
const same = tree.query(box(0, 0.5), 0x1);
const other = tree.query(box(0, 0.5), 0x2);
const all = tree.query(box(0, 0.5));
assert.deepEqual(same, [1]);
assert.equal(other.length, 0);
assert.deepEqual(all, [1]);
console.log(JSON.stringify(same));
console.log(JSON.stringify(other));
console.log(JSON.stringify(all));
```
**Out[9]=**
```text
[1]
[]
[1]
```

### Possible Issues

Every entry point validates its inputs and throws RangeError: bad padding, a non-safe-integer ID, non-finite or inverted bounds, a negative mask and a two-component vector.

**In[10]:=**
```ts
const tree = createDynamicTree();
const names = [];
for (const run of [
  () => createDynamicTree(-1),
  () => tree.upsert(1.5, { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] }),
  () => tree.upsert(1, { min: [NaN, 0, 0], max: [0, 0, 0] }),
  () => tree.upsert(1, { min: [1, 0, 0], max: [0, 1, 1] }),
  () => tree.query({ min: [0, 0, 0], max: [1, 1, 1] }, -1),
  () => tree.raycast([0, 0], [1, 0, 0]),
]) {
  try { run(); } catch (e) { names.push(e.name); }
}
assert.deepEqual(names, Array(6).fill('RangeError'));
console.log(names.join('\n'));
```
**Out[10]=**
```text
RangeError
RangeError
RangeError
RangeError
RangeError
RangeError
```

upsert returns false when the exact bounds stay inside the stored padded proxy and when only the mask changes; true is reserved for leaves that enter or re-enter the tree.

**In[11]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree(0.25);
tree.upsert(1, box(0, 0.5), 1);
const inside = tree.upsert(1, box(0.25, 0.5), 1);
const maskOnly = tree.upsert(1, box(0.25, 0.5), 2);
const outside = tree.upsert(1, box(0.5, 0.5), 2);
assert.equal(inside, false);
assert.equal(maskOnly, false);
assert.equal(outside, true);
console.log(inside);
console.log(maskOnly);
console.log(outside);
```
**Out[11]=**
```text
false
false
true
```

A visitor that returns 0 does not stop `visitRay` when more boxes contain the origin. Here it visits 2 boxes. A negative value stops the search after 1 box.

**In[12]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
tree.upsert(1, box(0, 1));
tree.upsert(2, box(0.5, 1));
tree.upsert(3, box(4, 0.5));
const visitsWith = (limit) => {
  let visits = 0;
  tree.visitRay([0, 0, 0], [1, 0, 0], Infinity, () => {
    visits += 1;
    return limit;
  });
  return visits;
};
const counts = [visitsWith(0), visitsWith(-1)];
assert.deepEqual(counts, [2, 1]);
console.log(counts);
```
**Out[12]=**
```text
[2,1]
```

## See Also

See [`DynamicTree`](DynamicTree.md) for the interface of the returned index, [`aabbOverlap`](aabbOverlap.md) for the inclusive overlap test behind `query`, [`TreeHit`](TreeHit.md) for the result shape of `cast`, and [`createWorld`](../world/createWorld.md) for the broadphase option that selects this structure.

[`DynamicTree`](DynamicTree.md) · [`aabbOverlap`](aabbOverlap.md) · [`TreeHit`](TreeHit.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/dynamic-tree.ts#L195`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/dynamic-tree.ts#L195)

<!-- END GENERATED -->
