[PhysJS Reference](../../index.md) / [Collision](index.md) / createSimplexCache

# createSimplexCache

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/simplex-cache.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/simplex-cache.ts#L51)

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

- The cache is a frozen object with three members: the `count` getter, the `stats` getter and `clear()`. The pair bindings live in an internal WeakMap keyed by the cache, so the object itself stores no world reference and never blocks garbage collection.
- Each query that receives the cache verifies the pair's shape geometry, reuses the last separating simplex as a warm start, then records a fresh counter snapshot. `stats` therefore describes the LAST completed query, not a running total: a cache used in a loop replaces `stats` on every query, and a failed query leaves the previous snapshot object in place.
- `stats` returns a frozen `SimplexCacheStats` snapshot: `evaluations` (distance evaluations, including sweep advancement samples), `warmStarts` (saved simplices that reprojected and verified), `fallbacks` (saved simplices rejected at verification, which forced a fresh search), `iterations` (planar edge visits, spatial GJK passes and warm-start checks; excludes EPA) and `geometryChanged` (whether the ordered geometry changed since the previous completed query). A fresh cache reads all counters as 0.
- The binding key covers the shape geometry only, in normalized catalog order including vertex order. Poses, velocities, rotations and other query options never reset the cache, so one cache follows a pair across pose changes and across the distance, sweep and contact queries. Any geometry edit, argument-order swap with different shapes or vertex reorder sets `geometryChanged` to `true` and discards the saved simplex (no warm start on that query).
- A verified warm start answers the distance with fewer iterations than a cold search; a rejected one increments `fallbacks` instead. Purely analytic pairs, such as a sphere point core against a capsule segment core or any pair involving a half-space, store no simplex at all: `count` stays 0 and `iterations` stays 0, while `evaluations` and `geometryChanged` still update.
- An overlapping pair reports no separating simplex: `count` reads 0 for a penetrating result, and the next separating query relearns. `timeOfImpact` on an initially overlapping pair returns `initialOverlap: true` and still records one evaluation.
- A failed query leaves the cache intact: counters, binding and the saved simplex persist with `count` unchanged, whether the input is rejected (for example `NaN` in a pose) or a sweep exhausts its convergence budget and throws. The next successful query still warm-starts.
- Passing an object that is not a cache throws `TypeError: expected a cache from createSimplexCache`. `clear()` discards the saved simplex, the geometry binding and every counter; the next query is a cold search, and `stats` reads as on a fresh cache.
- `createContactSimplexCache` serves the separate world-contact pass (`findContacts`); a pair cache and a contact cache are not interchangeable.

### TypeScript signatures

```ts
function createSimplexCache(): SimplexCache
```

## Examples

Additional imports for these examples

```ts
import { createSimplexCache, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh cache reads zero counters, reports count 0 and is itself frozen.

**In[1]:=**
```ts
const cache = createSimplexCache();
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
console.log(Math.round(cold.distance * 1e9) / 1e9, cache.stats.warmStarts);
shapeDistance(box, ball, { cache });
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
console.log(Math.round(shapeDistance(box, ball, { cache }).distance * 1e9) / 1e9);
console.log(Math.round(shapeDistance(box, { ...ball, position: [3.5, 0, 0] }, { cache }).distance * 1e9) / 1e9);
console.log(cache.stats.geometryChanged);
```
**Out[3]=**
```text
0.8
2.3
false
```

Only objects created by createSimplexCache bind, and a query that rejects its input leaves counters, binding and count untouched.

**In[4]:=**
```ts
const cache = createSimplexCache();
const box = { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] } };
const ball = { shape: { type: 'sphere', radius: 0.3 }, position: [2, 0, 0] };
shapeDistance(box, ball, { cache });
const last = cache.stats;
const count = cache.count;
try {
  shapeDistance(box, ball, { cache: { ...cache } });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  shapeDistance(box, { ...ball, position: [2, 0, NaN] }, { cache });
} catch (e) {
  console.log(e instanceof Error);
}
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
console.log(timeOfImpact(wall, next, { cache, maxFraction: 0 }) === undefined, cache.stats.warmStarts);
const hit = timeOfImpact(wall, next, { cache });
console.log(Math.round(hit.fraction * 1e6) / 1e6, cache.stats.warmStarts);
const after = shapeDistance(wall, next, { cache });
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
console.log(Math.round(d.distance * 1e9) / 1e9, cache.count, cache.stats.iterations);
console.log(JSON.stringify(cache.stats));
cache.clear();
console.log(cache.count, JSON.stringify(cache.stats) === JSON.stringify(createSimplexCache().stats));
```
**Out[6]=**
```text
1.25 0 0
{"evaluations":1,"iterations":0,"warmStarts":0,"fallbacks":0,"geometryChanged":false}
0 true
```

### Possible Issues

A geometry change discards the saved simplex: the next query relearns, with geometryChanged true and no warm start.

**In[7]:=**
```ts
const cache = createSimplexCache();
const ball = { shape: { type: 'circle', radius: 0.3 }, position: [2, 0] };
const thin = { shape: { type: 'rectangle', halfExtents: [0.9, 0.65] } };
const thick = { shape: { type: 'rectangle', halfExtents: [1.2, 0.65] } };
console.log(Math.round(shapeDistance(thin, ball, { cache }).distance * 1e9) / 1e9);
console.log(Math.round(shapeDistance(thick, ball, { cache }).distance * 1e9) / 1e9);
console.log(cache.stats.geometryChanged, cache.stats.warmStarts);
```
**Out[7]=**
```text
0.8
0.5
true 0
```

A sweep that exhausts its convergence budget throws, but the cache keeps its prior snapshot and simplex, so the next query still warm-starts.

**In[8]:=**
```ts
const cache = createSimplexCache();
const a = { shape: { type: 'rectangle', halfExtents: [0.9, 0.65] } };
const b = { shape: { type: 'rectangle', halfExtents: [0.35, 0.45] }, position: [2.7, -0.16], rotation: [0.38] };
const initial = shapeDistance(a, b, { cache });
const before = cache.stats;
try {
  timeOfImpact(a, { ...b, displacement: [-2.5, 0], angularDisplacement: [10000] }, { cache });
} catch (e) {
  console.log(e instanceof Error);
}
console.log(cache.stats === before);
const check = shapeDistance(a, b, { cache });
console.log(cache.stats.warmStarts, Math.abs(check.distance - initial.distance) < 1e-9);
```
**Out[8]=**
```text
true
true
1 true
```

## See Also

See [`shapeDistance`](shapeDistance.md) and [`timeOfImpact`](timeOfImpact.md) as the queries that consume the cache, [`createContactSimplexCache`](createContactSimplexCache.md) for the separate world-contact cache, and [`castShapePair`](castShapePair.md) as another cache consumer.

[`shapeDistance`](shapeDistance.md) · [`timeOfImpact`](timeOfImpact.md) · [`createContactSimplexCache`](createContactSimplexCache.md) · [`castShapePair`](castShapePair.md) · [`shapeContact`](shapeContact.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/simplex-cache.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/simplex-cache.ts#L51)

<!-- END GENERATED -->
