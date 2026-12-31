[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeContact

# shapeContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:251`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L251)

**Usage**

```ts
shapeContact(a, b, prediction?, options?)
```

`shapeContact(a, b, prediction?, options?)` returns the closest contact between two freely placed shapes, with local witnesses in both shape frames, when the separation is at most `prediction` metres, and `undefined` otherwise.

## Import

```ts
import { shapeContact } from '@danielsimonjr/physjs';
```

## Details

- `a` and `b` are `ShapePose` descriptors: a `shape`, a world `position` in metres (default origin) and a `rotation` (`[angle]` in radians about +z in 2-D, or a nonzero `[w, x, y, z]` quaternion in 3-D, which is normalized; default identity). Both shapes may come directly from [`getColliderPose`](../world/getColliderPose.md).
- `prediction` is an inclusive limit in metres. The call computes the pair separation and returns a `ShapeContact` only when `separation <= prediction`; the default `0` admits only touching or penetrating pairs. A larger value also returns pairs with a gap up to that distance.
- The result carries `distance` in metres (`max(0, separation)`), the signed `separation` in metres (negative for penetration, so the penetration depth is `-separation`), the world `normal` pointing from A toward B, the world witnesses `pointA` and `pointB`, and the same data in each shape's frame: `localPointA`, `localPointB`, `localNormalA` and `localNormalB`. `localNormalA` is `normal` expressed in A's frame, and `localNormalB` is the negation of `normal` expressed in B's frame, so each one points out of its own shape.
- `options.useRadii` defaults to true. Setting it to false measures the underlying cores with zero radius, e.g. a capsule's centre segment or the centres of two balls. `prediction` then limits the core separation.
- `options.cache` accepts a `SimplexCache` from [`createSimplexCache`](createSimplexCache.md) reused across successive queries. Two circles, two 3-D spheres or capsules, and a pair with a half-space do not need a simplex, so they save none. A call that throws leaves the cache unchanged.
- Both shapes must share dimension: two 2-D shapes or two 3-D shapes. A mix throws `RangeError`. Two half-spaces also throw `RangeError`, because they admit no finite pair of witnesses.
- Throws `RangeError` for a non-finite or negative `prediction` (checked first), for mismatched dimensions, for two half-spaces, for a zero quaternion, and for a non-finite component of a position or rotation. Throws `TypeError` for a non-boolean `useRadii`, for a position or rotation of the wrong length, and for a `cache` that `createSimplexCache()` did not make.
- Companions: [`shapeDistance`](shapeDistance.md) runs the same solve but always returns the distance data even for distant shapes; `shapeContact` filters by `prediction` and adds the local witnesses. [`castShapePair`](castShapePair.md) extends the pair query into time, sweeping fixed-orientation shapes with velocities and returning a `PairCastHit`.

### TypeScript signatures

```ts
function shapeContact(a: ShapePose, b: ShapePose, prediction?: number, options?: ShapeDistanceOptions): ShapeContact | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createSimplexCache, createWorld, getColliderPose, shapeContact, shapeDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

Two unit circles with centres 3 m apart have a gap of exactly 1 m, so prediction 1 reaches them.

**In[1]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [3, 0] };
const hit = shapeContact(a, b, 1);
const json = JSON.stringify({ distance: hit.distance, separation: hit.separation, pointA: hit.pointA, pointB: hit.pointB, normal: hit.normal });
assert.deepEqual(JSON.parse(json), { distance: 1, separation: 1, pointA: [1, 0], pointB: [2, 0], normal: [1, 0] });
console.log(json);
```
**Out[1]=**
```text
{"distance":1,"separation":1,"pointA":[1,0],"pointB":[2,0],"normal":[1,0]}
```

With the default prediction 0 a penetrating pair still returns: distance clamps to 0, and the separation -0.25 is a penetration depth of 0.25 m.

**In[2]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: a.shape, position: [0.75, 0] };
const hit = shapeContact(a, b);
const json = JSON.stringify({ distance: hit.distance, separation: hit.separation, localPointA: hit.localPointA, localPointB: hit.localPointB, localNormalA: hit.localNormalA, localNormalB: hit.localNormalB });
assert.deepEqual(JSON.parse(json), {
  distance: 0,
  separation: -0.25,
  localPointA: [0.5, 0],
  localPointB: [-0.5, 0],
  localNormalA: [1, 0],
  localNormalB: [-1, 0],
});
console.log(json);
```
**Out[2]=**
```text
{"distance":0,"separation":-0.25,"localPointA":[0.5,0],"localPointB":[-0.5,0],"localNormalA":[1,0],"localNormalB":[-1,0]}
```

A pair farther apart than prediction returns undefined; widening prediction to the gap admits it.

**In[3]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [3, 0] };
const far = shapeContact(a, b, 0.5);
const near = shapeContact(a, b, 1);
assert.equal(far, undefined);
assert.equal(near.separation, 1);
console.log(far);
console.log(near.separation);
```
**Out[3]=**
```text
undefined
1
```

### Scope

The same query in 3-D: two spheres of radius 0.5 m with centres 1.5 m apart have a gap of 0.5 m, with three-component witnesses.

**In[4]:=**
```ts
const a = { shape: { type: 'sphere', radius: 0.5 }, position: [0, 0, 0] };
const b = { shape: a.shape, position: [1.5, 0, 0] };
const hit = shapeContact(a, b, 0.5);
const json = JSON.stringify({ distance: hit.distance, pointA: hit.pointA, pointB: hit.pointB, localPointA: hit.localPointA });
assert.deepEqual(JSON.parse(json), { distance: 0.5, pointA: [0.5, 0, 0], pointB: [1, 0, 0], localPointA: [0.5, 0, 0] });
console.log(json);
```
**Out[4]=**
```text
{"distance":0.5,"pointA":[0.5,0,0],"pointB":[1,0,0],"localPointA":[0.5,0,0]}
```

A collider pose read back from a world feeds the query directly: two static unit circles, one offset by 3 m, have a gap of 1 m.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const handleA = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const handleB = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1, offset: [3, 0] });
const hit = shapeContact(getColliderPose(world, handleA), getColliderPose(world, handleB), 1);
const json = JSON.stringify([hit.pointA, hit.pointB]);
assert.equal(hit.separation, 1);
assert.deepEqual(JSON.parse(json), [[1, 0], [2, 0]]);
console.log(hit.separation);
console.log(json);
```
**Out[5]=**
```text
1
[[1,0],[2,0]]
```

`useRadii: false` measures the underlying cores: unit circles with centres 2.25 m apart report a core gap of 2.25 m against a surface gap of 0.25 m.

**In[6]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [2.25, 0] };
const surfaces = shapeContact(a, b, 0.25);
const cores = shapeContact(a, b, 2.25, { useRadii: false });
assert.equal(surfaces.separation, 0.25);
assert.equal(cores.separation, 2.25);
console.log(surfaces.separation);
console.log(cores.separation);
```
**Out[6]=**
```text
0.25
2.25
```

### Properties and Relations

A shared SimplexCache reused across successive queries of the same pair returns the same contact. The second query counts 1 warm start.

**In[7]:=**
```ts
const a = { shape: { type: 'rectangle', halfExtents: [1, 1] }, position: [0, 0] };
const b = { shape: { type: 'circle', radius: 1 }, position: [3.5, 0] };
const cache = createSimplexCache();
const first = shapeContact(a, b, 1.6, { cache });
const second = shapeContact(a, b, 1.6, { cache });
assert.equal(first.separation, 1.5);
assert.equal(second.separation, 1.5);
assert.equal(first.pointA[0], 1);
assert.equal(second.pointA[0], 1);
assert.equal(cache.stats.warmStarts, 1);
console.log(first.separation, second.separation, first.pointA[0], second.pointA[0]);
```
**Out[7]=**
```text
1.5 1.5 1 1
```

Swapping the arguments solves the same separation. The world normal flips, and the local witnesses swap frames.

**In[8]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 } };
const b = { shape: a.shape, position: [3, 0] };
const hit = shapeContact(a, b, 1);
const reverse = shapeContact(b, a, 1);
const json = JSON.stringify({ localPointA: reverse.localPointA, localPointB: reverse.localPointB, localNormalA: reverse.localNormalA });
assert.equal(hit.separation, 1);
assert.equal(reverse.separation, 1);
assert.equal(hit.normal[0], 1);
assert.equal(reverse.normal[0], -1);
assert.deepEqual(JSON.parse(json), { localPointA: [-1, 0], localPointB: [1, 0], localNormalA: [-1, 0] });
console.log(hit.separation, reverse.separation, hit.normal[0], reverse.normal[0]);
console.log(json);
```
**Out[8]=**
```text
1 1 1 -1
{"localPointA":[-1,0],"localPointB":[1,0],"localNormalA":[-1,0]}
```

`shapeDistance` always returns the separation data; `shapeContact` drops pairs outside the prediction interval. Here the gap is 1 m and the prediction is 0.

**In[9]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [3, 0] };
const data = shapeDistance(a, b);
const dropped = shapeContact(a, b, 0);
const kept = shapeContact(a, b, 1);
assert.equal(data.separation, 1);
assert.equal(dropped, undefined);
assert.equal(kept.separation, 1);
console.log(data.separation, dropped);
console.log(kept.separation);
```
**Out[9]=**
```text
1 undefined
1
```

### Possible Issues

A non-finite or negative prediction throws before the solve, as does a non-boolean useRadii option.

**In[10]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 } };
const b = { shape: a.shape, position: [3, 0] };
const errors = [];
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
    console.log(e.name + ': ' + e.message);
  }
};
for (const p of [NaN, Infinity, -1]) attempt(() => shapeContact(a, b, p));
attempt(() => shapeContact(a, b, 1, { useRadii: 'no' }));
assert.deepEqual(errors, [
  'RangeError: invalid contact prediction',
  'RangeError: invalid contact prediction',
  'RangeError: invalid contact prediction',
  'TypeError: useRadii must be boolean',
]);
```
**Out[10]=**
```text
RangeError: invalid contact prediction
RangeError: invalid contact prediction
RangeError: invalid contact prediction
TypeError: useRadii must be boolean
```

A 2-D/3-D mix and a pair of half-spaces have no solvable contact and throw.

**In[11]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 } };
const sphere = { shape: { type: 'sphere', radius: 1 } };
const planeA = { shape: { type: 'halfSpace2d', normal: [0, 1] } };
const planeB = { shape: { type: 'halfSpace2d', normal: [0, -1] }, position: [2, 0] };
const errors = [];
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => shapeContact(circle, sphere, 1));
attempt(() => shapeContact(planeA, planeB, 1));
assert.deepEqual(errors, [
  'RangeError: both shapes must have the same dimension',
  'RangeError: two half-spaces have no finite pair of witnesses',
]);
```
**Out[11]=**
```text
RangeError: both shapes must have the same dimension
RangeError: two half-spaces have no finite pair of witnesses
```

## See Also

See [`shapeDistance`](shapeDistance.md) for the unfiltered distance query, [`castShapePair`](castShapePair.md) and [`timeOfImpact`](timeOfImpact.md) for swept pair queries, [`createSimplexCache`](createSimplexCache.md) for the reusable separating-simplex cache, and [`getColliderPose`](../world/getColliderPose.md) for poses read back from a world.

[`shapeDistance`](shapeDistance.md) · [`castShapePair`](castShapePair.md) · [`timeOfImpact`](timeOfImpact.md) · [`createSimplexCache`](createSimplexCache.md) · [`getColliderPose`](../world/getColliderPose.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L251`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L251)

<!-- END GENERATED -->
