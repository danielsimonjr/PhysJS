[PhysJS Reference](../../index.md) / [Collision](index.md) / createDynamicTree

# createDynamicTree

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/dynamic-tree.ts:129`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/dynamic-tree.ts#L129)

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

- Generic factory: `T extends number` is the ID type and defaults to `number`. The return object exposes a `size` getter plus `upsert`, `remove`, `query`, `cast`, `raycast`, `rebuild` and `stats`.
- The optional `padding` is a margin in metres (default 0) added to every leaf proxy while the exact bounds are stored separately: an `upsert` whose exact bounds still fit inside the stored proxy returns `false` and keeps the proxy, so small movements avoid reinsertion. Proxy components clamp at ±Number.MAX_VALUE.
- Validation throws `RangeError`: `padding` must be finite and non-negative; `upsert` needs a safe-integer ID, three finite components per bound with `min` not exceeding `max` on every axis, and a uint32 `membership` (default `0xffffffff`); `query` and `cast` validate their boxes; `cast` and `raycast` need three finite components in every vector; `query` validates its mask.
- `query(box, mask)` tests inclusive overlap against exact bounds only, never the padded proxies, and returns IDs in ascending order. Boundary contact counts as overlap.
- `cast(box, translation, mask)` sweeps the box over the full displacement and returns `{ id, fraction }` hits in `TreeHit` objects sorted by fraction and then ID. `fraction` is the slab-test entry fraction in [0, 1] against exact bounds; a box that starts overlapping a leaf reports fraction 0, and one that reaches the far end of a leaf at the last instant reports fraction 1. `raycast(origin, translation, mask)` is the degenerate case of a point box at `origin`.
- `rebuild()` rebuilds the hierarchy from the exact bounds by a median split along the widest axis and recomputes each proxy from exact bounds plus `padding`. For n leaves the rebuilt height is `Math.ceil(Math.log2(n))`; `maxBalance` is 0 when n is a power of two and stays at 1 or less otherwise.
- `stats()` returns `{ height, nodes, areaRatio, maxBalance }`; `nodes` counts leaves and branches (2n-1 for n leaves), and `areaRatio` is the sum of node proxy surface areas in square metres divided by the root surface area. The empty tree reports zeros for all four values. Incremental insertion keeps `maxBalance` at 1 or less.
- `upsert` copies the supplied bounds, so later mutation of the caller's arrays does not change the tree.
- In a planar 2-D scene store three components with zero-extent z bounds at 0, matching the world module's convention.
- The tree backs the `tree` broadphase: `createWorld({ solver: { broadphase: 'tree' } })`. Companion `aabbOverlap` is the inclusive pair test behind `query`.

### TypeScript signatures

```ts
function createDynamicTree<T extends number = number>(padding?: number): DynamicTree<T>
```

## Examples

Additional imports for these examples

```ts
import { createDynamicTree } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a tree, store two proxies and query the exact bounds for overlap with a probe box.

**In[1]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
console.log(tree.upsert(1, box(0, 0.5)));
tree.upsert(2, box(10, 0.5));
console.log(JSON.stringify(tree.query(box(0.4, 0.5))));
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
console.log(tree.upsert(1, box(0.05, 0.5)));
console.log(tree.upsert(1, box(0.2, 0.5)));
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
console.log(tree.remove(3));
console.log(tree.remove(3));
console.log(JSON.stringify(tree.query(box(0, 0.5))));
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
console.log(JSON.stringify(tree.query({ min: [0.5, 0, 0], max: [2.5, 0.5, 0] })));
```
**Out[4]=**
```text
[0,1]
```

### Properties and Relations

raycast is the point-box case of cast: both return TreeHit records in fraction order against exact bounds.

**In[5]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
tree.upsert(2, box(0.5, 0.5));
tree.upsert(9, box(2, 0.5));
console.log(JSON.stringify(tree.raycast([-1, 0, 0], [2.5, 0, 0])));
console.log(JSON.stringify(tree.cast(box(2, 0.5), [-2, 0, 0])));
```
**Out[5]=**
```text
[{"id":2,"fraction":0.4},{"id":9,"fraction":1}]
[{"id":9,"fraction":0},{"id":2,"fraction":0.25}]
```

Incremental inserts hold maxBalance at 1 or less and 2n-1 nodes for n leaves; rebuild() resets the 32-leaf tree to a perfectly balanced median split of height ceil(log2 32) with maxBalance 0.

**In[6]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
for (let i = 0; i < 32; i++) tree.upsert(i, box(i, 0.5));
const before = tree.stats();
console.log(before.nodes, before.maxBalance <= 1);
tree.rebuild();
const after = tree.stats();
console.log(after.height, after.maxBalance);
```
**Out[6]=**
```text
63 true
5 0
```

The membership mask filters leaves by bitwise AND: a leaf with mask 0x1 answers only mask 0x1 queries and a default all-ones mask passes everything.

**In[7]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree();
tree.upsert(1, box(0, 0.5), 0x1);
tree.upsert(2, box(3, 0.5), 0xfffffffe);
console.log(JSON.stringify(tree.query(box(0, 0.5), 0x1)));
console.log(JSON.stringify(tree.query(box(0, 0.5), 0x2)));
console.log(JSON.stringify(tree.query(box(0, 0.5))));
```
**Out[7]=**
```text
[1]
[]
[1]
```

### Possible Issues

Every entry point validates its inputs and throws RangeError: bad padding, a non-safe-integer ID, non-finite or inverted bounds, a negative mask and a two-component vector.

**In[8]:=**
```ts
const tree = createDynamicTree();
for (const run of [
  () => createDynamicTree(-1),
  () => tree.upsert(1.5, { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] }),
  () => tree.upsert(1, { min: [NaN, 0, 0], max: [0, 0, 0] }),
  () => tree.upsert(1, { min: [1, 0, 0], max: [0, 1, 1] }),
  () => tree.query({ min: [0, 0, 0], max: [1, 1, 1] }, -1),
  () => tree.raycast([0, 0], [1, 0, 0]),
]) {
  try { run(); } catch (e) { console.log(e.name); }
}
```
**Out[8]=**
```text
RangeError
RangeError
RangeError
RangeError
RangeError
RangeError
```

upsert returns false when the exact bounds stay inside the stored padded proxy and when only the mask changes; true is reserved for leaves that enter or re-enter the tree.

**In[9]:=**
```ts
const box = (x, r) => ({ min: [x - r, -r, -r], max: [x + r, r, r] });
const tree = createDynamicTree(0.25);
tree.upsert(1, box(0, 0.5), 1);
console.log(tree.upsert(1, box(0.25, 0.5), 1));
console.log(tree.upsert(1, box(0.25, 0.5), 2));
console.log(tree.upsert(1, box(0.5, 0.5), 2));
```
**Out[9]=**
```text
false
false
true
```

## See Also

See [`DynamicTree`](DynamicTree.md) for the interface of the returned index, [`aabbOverlap`](aabbOverlap.md) for the inclusive overlap test behind `query`, [`TreeHit`](TreeHit.md) for the result shape of `cast`, and [`createWorld`](createWorld.md) for the broadphase option that selects this structure.

[`DynamicTree`](DynamicTree.md) · [`aabbOverlap`](aabbOverlap.md) · [`TreeHit`](TreeHit.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/dynamic-tree.ts#L129`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/dynamic-tree.ts#L129)

<!-- END GENERATED -->
