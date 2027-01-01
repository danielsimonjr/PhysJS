[PhysJS Reference](../../index.md) / [Collision](index.md) / createSimplexCache

# createSimplexCache

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/simplex-cache.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/simplex-cache.ts#L51)

**Usage**

```ts
createSimplexCache()
```

`createSimplexCache()` allocates an empty warm-start cache for one convex pair: a frozen object that `shapeDistance`, `timeOfImpact`, `shapeContact` and `castShapePair` accept through their `cache` option.

## Import

```ts
import { createSimplexCache } from '@danielsimonjr/physjs';
```

## Details

- The cache is a frozen object with three members: the `count` getter (vertex pairs in the saved separating simplex, 0 when empty), the `stats` getter and `clear()`. The pair binding lives in an internal WeakMap keyed by the cache. It holds the shape geometry, the saved simplex and the counters, but no world state and no query results.
- Each query that receives the cache compares the pair's shape geometry with the last query, tries the saved simplex as a warm start, then records a fresh counter snapshot. `stats` therefore describes the LAST completed query, not a running total: a cache used in a loop replaces `stats` on every query. A sweep that finds no impact is also a completed query.
- `stats` returns a frozen `SimplexCacheStats` snapshot: `evaluations` (distance evaluations, including sweep advancement samples), `warmStarts` (evaluations answered by a saved simplex that reprojected and verified), `fallbacks` (saved simplices rejected at verification, which forced a fresh search), `iterations` (planar edge visits, spatial GJK passes and warm-start checks; excludes EPA) and `geometryChanged` (whether the ordered geometry changed since the previous completed query). A fresh cache reads all counters as 0 and `geometryChanged` as `false`.
- The binding key covers the shape geometry only, in normalized catalog order including vertex order. Poses, velocities, rotations and other query options never reset the cache, so one cache follows a pair across pose changes and across the distance, sweep and contact queries. Any geometry edit, argument-order swap with different shapes or vertex reorder sets `geometryChanged` to `true` and discards the saved simplex (no warm start from it).
- A verified warm start answers a distance evaluation in one counted iteration. A rejected one costs that iteration as well as the fresh search, and increments `fallbacks` instead. Pairs with no edge to search store no simplex at all: a 3-D pair of spheres or capsules, two circles, or any pair with a half-space. For these pairs `count` and `iterations` stay 0, while `evaluations` and `geometryChanged` still update.
- The simplex separates the cores, which exclude the sweep radii. When the cores themselves overlap, no separating simplex exists: `count` reads 0 and the next separating query relearns. When only the radii overlap, as with a circle whose centre stays outside a rectangle, `separation` is negative but the simplex is kept. With the default `stopAtPenetration`, `timeOfImpact` on an initially overlapping pair returns `initialOverlap: true` and records one evaluation. With `stopAtPenetration: false`, a rotating or curved sweep that leaves the overlap continues to sample poses, so one query can record several evaluations, also when it returns `undefined`.
- A failed query leaves the cache intact: the `stats` object, the binding and the saved simplex persist, whether the input is rejected (for example `NaN` in a pose) or a sweep exhausts its convergence budget and throws. The next query can still warm-start.
- Passing an object that is not a cache throws `TypeError: expected a cache from createSimplexCache`. `clear()` discards the saved simplex, the geometry binding and every counter; the next query is a cold search, and `stats` reads as on a fresh cache.
- `createContactSimplexCache` serves world contact passes (`findContacts`) and continuous steps; a pair cache and a contact cache are not interchangeable.

### TypeScript signatures

```ts
function createSimplexCache(): SimplexCache
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { createSimplexCache, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh cache reads zero counters, reports count 0 and is itself frozen.

**In[1]:=**
```ts
const cache = createSimplexCache();
assert.deepEqual(cache.stats, { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, geometryChanged: false });
assert.equal(cache.count, 0);
assert.ok(Object.isFrozen(cache) && Object.isFrozen(cache.stats));
console.log(JSON.stringify(cache.stats));
console.log(Object.isFrozen(cache), Object.isFrozen(cache.stats), cache.count);
```
**Out[1]=**
```text
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"geometryChanged":false}
true true 0
```

A second identical distance query warm-starts from the simplex recorded by the first.

**In[2]:=**
```ts
const cache = createSimplexCache();
const box = { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] } };
const ball = { shape: { type: 'sphere', radius: 0.3 }, position: [2, 0, 0] };
const cold = shapeDistance(box, ball, { cache });
assert.ok(Math.abs(cold.distance - 0.8) < 1e-9);
assert.equal(cache.stats.warmStarts, 0);
console.log(Math.round(cold.distance * 1e9) / 1e9, cache.stats.warmStarts);
shapeDistance(box, ball, { cache });
assert.equal(cache.stats.warmStarts, 1);
assert.equal(cache.stats.evaluations, 1);
assert.equal(cache.stats.geometryChanged, false);
console.log(cache.stats.warmStarts, cache.stats.evaluations, cache.stats.geometryChanged);
```
**Out[2]=**
```text
0.8 0
1 1 false
```

### Scope

The cache stays bound across pose changes: only shape geometry enters the binding key.

**In[3]:=**
```ts
const cache = createSimplexCache();
const box = { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] } };
const ball = { shape: { type: 'sphere', radius: 0.3 }, position: [2, 0, 0] };
const near = shapeDistance(box, ball, { cache }).distance;
const far = shapeDistance(box, { ...ball, position: [3.5, 0, 0] }, { cache }).distance;
assert.ok(Math.abs(near - 0.8) < 1e-9);
assert.ok(Math.abs(far - 2.3) < 1e-9);
assert.equal(cache.stats.geometryChanged, false);
console.log(Math.round(near * 1e9) / 1e9);
console.log(Math.round(far * 1e9) / 1e9);
console.log(cache.stats.geometryChanged);
```
**Out[3]=**
```text
0.8
2.3
false
```

Only objects created by createSimplexCache bind, and a query that rejects its input leaves the stats object and the count untouched.

**In[4]:=**
```ts
const cache = createSimplexCache();
const box = { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] } };
const ball = { shape: { type: 'sphere', radius: 0.3 }, position: [2, 0, 0] };
shapeDistance(box, ball, { cache });
const last = cache.stats;
const count = cache.count;
const errorOf = (run) => {
  try {
    run();
  } catch (e) {
    return e;
  }
};
const copied = errorOf(() => shapeDistance(box, ball, { cache: { ...cache } }));
assert.equal(copied.name + ': ' + copied.message, 'TypeError: expected a cache from createSimplexCache');
const rejected = errorOf(() => shapeDistance(box, { ...ball, position: [2, 0, NaN] }, { cache }));
assert.equal(rejected.name + ': ' + rejected.message, 'RangeError: position[2] must be a finite number; got NaN');
assert.equal(cache.stats, last);
assert.equal(cache.count, count);
assert.equal(cache.stats.warmStarts, 0);
console.log(copied.name + ': ' + copied.message);
console.log(rejected instanceof Error);
console.log(cache.stats === last, cache.count === count, cache.stats.warmStarts);
```
**Out[4]=**
```text
TypeError: expected a cache from createSimplexCache
true
true true 0
```

### Properties and Relations

One cache serves distance and sweep queries alike: the sweep warm-starts from the recorded distance simplex, and the following distance query warm-starts again.

**In[5]:=**
```ts
const cache = createSimplexCache();
const wall = { shape: { type: 'rectangle', halfExtents: [0.5, 2] } };
const ball = { shape: { type: 'circle', radius: 0.25 }, position: [1.75, 0.2] };
shapeDistance(wall, ball, { cache });
const next = { ...ball, displacement: [-2, 0] };
const miss = timeOfImpact(wall, next, { cache, maxFraction: 0 });
assert.equal(miss, undefined);
assert.equal(cache.stats.warmStarts, 1);
console.log(miss === undefined, cache.stats.warmStarts);
const hit = timeOfImpact(wall, next, { cache });
assert.ok(Math.abs(hit.fraction - 0.5) < 1e-9);
assert.equal(cache.stats.warmStarts, 2);
console.log(Math.round(hit.fraction * 1e6) / 1e6, cache.stats.warmStarts);
const after = shapeDistance(wall, next, { cache });
assert.ok(Math.abs(after.distance - 1) < 1e-9);
assert.equal(cache.stats.warmStarts, 1);
console.log(Math.round(after.distance * 1e9) / 1e9, cache.stats.warmStarts);
```
**Out[5]=**
```text
true 1
0.5 2
1 1
```

An analytic pair such as a capsule segment core against a sphere point core stores no simplex and runs no iterations, and clear() resets the cache to a fresh state.

**In[6]:=**
```ts
const cache = createSimplexCache();
const capsule = { shape: { type: 'capsule', radius: 0.25, halfHeight: 0.4 } };
const sphere = { shape: { type: 'sphere', radius: 0.5 }, position: [2, 0, 0] };
const d = shapeDistance(capsule, sphere, { cache });
assert.ok(Math.abs(d.distance - 1.25) < 1e-9);
assert.equal(cache.count, 0);
assert.deepEqual(cache.stats, { evaluations: 1, iterations: 0, warmStarts: 0, fallbacks: 0, geometryChanged: false });
console.log(Math.round(d.distance * 1e9) / 1e9, cache.count, cache.stats.iterations);
console.log(JSON.stringify(cache.stats));
cache.clear();
assert.equal(cache.count, 0);
assert.deepEqual(cache.stats, createSimplexCache().stats);
console.log(cache.count, JSON.stringify(cache.stats) === JSON.stringify(createSimplexCache().stats));
```
**Out[6]=**
```text
1.25 0 0
{"evaluations":1,"iterations":0,"warmStarts":0,"fallbacks":0,"geometryChanged":false}
0 true
```

A spinning cube starts inside a block and moves away. The default query stops at the overlap after 1 evaluation and saves no simplex. With `stopAtPenetration: false` the sweep samples more poses, finds no impact, and saves the simplex of the last clear pose.

**In[7]:=**
```ts
const block = { shape: { type: 'box', halfExtents: [1, 1, 1] } };
const cube = { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, position: [1.2, 0, 0], displacement: [1, 0, 0], angularDisplacement: [0, 0, 1.5] };
const stopCache = createSimplexCache();
const stopped = timeOfImpact(cube, block, { cache: stopCache });
assert.equal(stopped.fraction, 0);
assert.equal(stopCache.stats.evaluations, 1);
assert.equal(stopCache.count, 0);
console.log(stopped.fraction, stopCache.stats.evaluations, stopCache.count);
const leaveCache = createSimplexCache();
const cleared = timeOfImpact(cube, block, { cache: leaveCache, stopAtPenetration: false });
assert.equal(cleared, undefined);
assert.ok(leaveCache.stats.evaluations > 1);
assert.ok(leaveCache.count > 0);
console.log(cleared === undefined, leaveCache.stats.evaluations > 1, leaveCache.count > 0);
```
**Out[7]=**
```text
0 1 0
true true true
```

### Possible Issues

A geometry change discards the saved simplex: the next query relearns, with geometryChanged true and no warm start.

**In[8]:=**
```ts
const cache = createSimplexCache();
const ball = { shape: { type: 'circle', radius: 0.3 }, position: [2, 0] };
const thin = { shape: { type: 'rectangle', halfExtents: [0.9, 0.65] } };
const thick = { shape: { type: 'rectangle', halfExtents: [1.2, 0.65] } };
const before = shapeDistance(thin, ball, { cache }).distance;
const after = shapeDistance(thick, ball, { cache }).distance;
assert.ok(Math.abs(before - 0.8) < 1e-9);
assert.ok(Math.abs(after - 0.5) < 1e-9);
assert.equal(cache.stats.geometryChanged, true);
assert.equal(cache.stats.warmStarts, 0);
console.log(Math.round(before * 1e9) / 1e9);
console.log(Math.round(after * 1e9) / 1e9);
console.log(cache.stats.geometryChanged, cache.stats.warmStarts);
```
**Out[8]=**
```text
0.8
0.5
true 0
```

A negative separation does not always empty the cache. A circle that overlaps a rectangle by 0.3 m with its centre outside keeps a simplex of 2 vertex pairs; with its centre inside, the count falls to 0 and the query records 1 fallback.

**In[9]:=**
```ts
const cache = createSimplexCache();
const block = { shape: { type: 'rectangle', halfExtents: [1, 1] } };
const ball = { shape: { type: 'circle', radius: 0.5 } };
const shallow = shapeDistance(block, { ...ball, position: [1.2, 0] }, { cache });
assert.ok(Math.abs(shallow.separation + 0.3) < 1e-9);
assert.equal(cache.count, 2);
console.log(Math.round(shallow.separation * 1e9) / 1e9, cache.count);
const deep = shapeDistance(block, { ...ball, position: [0.5, 0] }, { cache });
assert.ok(Math.abs(deep.separation + 1) < 1e-9);
assert.equal(cache.count, 0);
assert.equal(cache.stats.fallbacks, 1);
console.log(Math.round(deep.separation * 1e9) / 1e9, cache.count, cache.stats.fallbacks);
```
**Out[9]=**
```text
-0.3 2
-1 0 1
```

A sweep that exhausts its convergence budget throws, but the cache keeps its prior snapshot and simplex, so the next query still warm-starts.

**In[10]:=**
```ts
const cache = createSimplexCache();
const a = { shape: { type: 'rectangle', halfExtents: [0.9, 0.65] } };
const b = { shape: { type: 'rectangle', halfExtents: [0.35, 0.45] }, position: [2.7, -0.16], rotation: [0.38] };
const initial = shapeDistance(a, b, { cache });
const before = cache.stats;
let error;
try {
  timeOfImpact(a, { ...b, displacement: [-2.5, 0], angularDisplacement: [10000] }, { cache });
} catch (e) {
  error = e;
}
assert.ok(error instanceof RangeError);
assert.ok(/converge/.test(error.message));
assert.equal(cache.stats, before);
console.log(error instanceof Error);
console.log(cache.stats === before);
const check = shapeDistance(a, b, { cache });
assert.equal(cache.stats.warmStarts, 1);
assert.ok(Math.abs(check.distance - initial.distance) < 1e-9);
console.log(cache.stats.warmStarts, Math.abs(check.distance - initial.distance) < 1e-9);
```
**Out[10]=**
```text
true
true
1 true
```

## See Also

See [`shapeDistance`](shapeDistance.md) and [`timeOfImpact`](timeOfImpact.md) as the queries that consume the cache, [`createContactSimplexCache`](createContactSimplexCache.md) for the separate world-contact cache, and [`castShapePair`](castShapePair.md) and [`shapeContact`](shapeContact.md) as the other cache consumers.

[`shapeDistance`](shapeDistance.md) · [`timeOfImpact`](timeOfImpact.md) · [`createContactSimplexCache`](createContactSimplexCache.md) · [`castShapePair`](castShapePair.md) · [`shapeContact`](shapeContact.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/simplex-cache.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/simplex-cache.ts#L51)

<!-- END GENERATED -->
