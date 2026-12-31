[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeContact

# ShapeContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:232`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L232)

**Usage**

```ts
shapeContact(a, b, prediction?, options?)
```

`shapeContact(a, b, prediction?, options?)` returns the closest contact between two freely placed shapes, with local witnesses in both shape frames, when the separation is at most `prediction` metres, and `undefined` otherwise.

## Import

```ts
import type { ShapeContact } from '@danielsimonjr/physjs';
```

## Details

- `a` and `b` are `ShapePose` descriptors: a `shape`, a world `position` in metres (default origin) and a `rotation` (`[angle]` in 2-D, `wxyz` quaternion in 3-D, default identity). Both shapes may come directly from [`getColliderPose`](getColliderPose.md).
- `prediction` is a tolerance in metres. The call computes the pair separation and returns a `ShapeContact` only when `separation <= prediction`; the default `0` admits only touching or penetrating pairs. Larger values act as a speculative contact window for broad-phase-style prefetch.
- The result carries `distance` in metres (`max(0, separation)`), the signed `separation` in metres (negative for penetration, so the penetration depth is the reversed sign), the world `normal` pointing from A toward B, the world witnesses `pointA` and `pointB`, and the same data in each shape's frame: `localPointA`, `localPointB`, `localNormalA` and `localNormalB`. `localNormalA` is A's outward normal and `localNormalB` is the negation of `normal`, expressed in B's frame.
- `options.useRadii` defaults to true. Setting it to false measures the underlying cores with zero radius, e.g. a capsule's centre segment or the centres of two balls.
- `options.cache` accepts a `SimplexCache` from [`createSimplexCache`](createSimplexCache.md) reused across successive queries of the same pair. Input is validated before the solve, so invalid options never publish into the shared cache.
- Both shapes must share dimension: two 2-D shapes or two 3-D shapes. A mix throws `RangeError`. Two half-spaces also throw `RangeError`, because they admit no finite pair of witnesses.
- Throws `RangeError` for a non-finite or negative `prediction` (checked before the solve), for mismatched dimensions, and for two half-spaces; throws `TypeError` for a non-boolean `useRadii` or a position or rotation of the wrong length or non-finite entries.
- Companions: [`shapeDistance`](shapeDistance.md) runs the same solve but always returns the distance data even for distant shapes; `shapeContact` filters by `prediction` and adds the local witnesses. [`castShapePair`](castShapePair.md) extends the pair query into time, sweeping fixed-orientation shapes with velocities and returning a `PairCastHit`.

### TypeScript signatures

```ts
interface ShapeContact
```

## Public Members

<a id="member-localpointa"></a>
- `readonly localPointA: number[]` — *Unverified: no doc comment*
<a id="member-localpointb"></a>
- `readonly localPointB: number[]` — *Unverified: no doc comment*
<a id="member-localnormala"></a>
- `readonly localNormalA: number[]` — *Unverified: no doc comment*
<a id="member-localnormalb"></a>
- `readonly localNormalB: number[]` — *Unverified: no doc comment*
<a id="member-distance"></a>
- `readonly distance: number` — Unsigned distance in metres, zero on contact or penetration.
<a id="member-separation"></a>
- `readonly separation: number` — Signed gap in metres. A negative value gives the penetration depth with reversed sign.
<a id="member-normal"></a>
- `readonly normal: number[]` — World-space unit normal from A toward B.
<a id="member-pointa"></a>
- `readonly pointA: number[]` — A witness on A, in world coordinates.
<a id="member-pointb"></a>
- `readonly pointB: number[]` — A witness on B, in world coordinates.

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createSimplexCache, createWorld, getColliderPose, shapeContact, shapeDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

Two unit circles 3 m apart have a gap of exactly 1 m, so prediction 1 reaches them.

**In[1]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [3, 0] };
const hit = shapeContact(a, b, 1);
console.log(JSON.stringify({ distance: hit.distance, separation: hit.separation, pointA: hit.pointA, pointB: hit.pointB, normal: hit.normal }));
```
**Out[1]=**
```text
{"distance":1,"separation":1,"pointA":[1,0],"pointB":[2,0],"normal":[1,0]}
```

With the default prediction 0 a penetrating pair still returns: distance clamps to 0 and the negative separation is the penetration depth.

**In[2]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: a.shape, position: [0.75, 0] };
const hit = shapeContact(a, b);
console.log(JSON.stringify({ distance: hit.distance, separation: hit.separation, localPointA: hit.localPointA, localPointB: hit.localPointB, localNormalA: hit.localNormalA, localNormalB: hit.localNormalB }));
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
console.log(shapeContact(a, b, 0.5));
console.log(shapeContact(a, b, 1).separation);
```
**Out[3]=**
```text
undefined
1
```

### Scope

The same query in 3-D: two spheres 1.5 m apart touch at radius, with three-component witnesses.

**In[4]:=**
```ts
const a = { shape: { type: 'sphere', radius: 0.5 }, position: [0, 0, 0] };
const b = { shape: a.shape, position: [1.5, 0, 0] };
const hit = shapeContact(a, b, 0.5);
console.log(JSON.stringify({ distance: hit.distance, pointA: hit.pointA, pointB: hit.pointB, localPointA: hit.localPointA }));
```
**Out[4]=**
```text
{"distance":0.5,"pointA":[0.5,0,0],"pointB":[1,0,0],"localPointA":[0.5,0,0]}
```

A collider pose read back from a world feeds the query directly: two static circles, one offset 3 m, touch at a gap of 1 m.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const handleA = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const handleB = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1, offset: [3, 0] });
const hit = shapeContact(getColliderPose(world, handleA), getColliderPose(world, handleB), 1);
console.log(hit.separation);
console.log(JSON.stringify([hit.pointA, hit.pointB]));
```
**Out[5]=**
```text
1
[[1,0],[2,0]]
```

`useRadii: false` measures the underlying cores: unit circles 2.25 m apart report a core gap of 2.25 m against a surface gap of 0.25 m.

**In[6]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [2.25, 0] };
console.log(shapeContact(a, b, 0.25).separation);
console.log(shapeContact(a, b, 2.25, { useRadii: false }).separation);
```
**Out[6]=**
```text
0.25
2.25
```

### Properties and Relations

A shared SimplexCache reused across successive queries of the same pair returns identical contacts.

**In[7]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [3.5, 0] };
const cache = createSimplexCache();
const first = shapeContact(a, b, 1.6, { cache });
const second = shapeContact(a, b, 1.6, { cache });
console.log(first.separation, second.separation, first.pointA[0], second.pointA[0]);
```
**Out[7]=**
```text
1.5 1.5 1 1
```

Swapping the arguments solves the same separation, with the world normal and the local witnesses swapping frames.

**In[8]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 } };
const b = { shape: a.shape, position: [3, 0] };
const hit = shapeContact(a, b, 1);
const reverse = shapeContact(b, a, 1);
console.log(hit.separation, reverse.separation, hit.normal[0], reverse.normal[0]);
console.log(JSON.stringify({ localPointA: reverse.localPointA, localPointB: reverse.localPointB, localNormalA: reverse.localNormalA }));
```
**Out[8]=**
```text
1 1 1 -1
{"localPointA":[-1,0],"localPointB":[1,0],"localNormalA":[-1,0]}
```

`shapeDistance` always returns the separation data; `shapeContact` drops pairs outside the prediction interval, at prediction 0 here a separated 1 m gap.

**In[9]:=**
```ts
const a = { shape: { type: 'circle', radius: 1 }, position: [0, 0] };
const b = { shape: a.shape, position: [3, 0] };
console.log(shapeDistance(a, b).separation, shapeContact(a, b, 0));
console.log(shapeContact(a, b, 1).separation);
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
for (const p of [NaN, Infinity, -1]) {
  try { shapeContact(a, b, p); } catch (e) { console.log(e.name + ': ' + e.message); }
}
try { shapeContact(a, b, 1, { useRadii: 'no' }); } catch (e) { console.log(e.name + ': ' + e.message); }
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
try { shapeContact(circle, sphere, 1); } catch (e) { console.log(e.name + ': ' + e.message); }
const planeA = { shape: { type: 'halfSpace2d', normal: [0, 1] } };
const planeB = { shape: { type: 'halfSpace2d', normal: [0, -1] }, position: [2, 0] };
try { shapeContact(planeA, planeB, 1); } catch (e) { console.log(e.name + ': ' + e.message); }
```
**Out[11]=**
```text
RangeError: both shapes must have the same dimension
RangeError: two half-spaces have no finite pair of witnesses
```

## See Also

See [`shapeDistance`](shapeDistance.md) for the unfiltered distance query, [`castShapePair`](castShapePair.md) and [`timeOfImpact`](timeOfImpact.md) for swept pair queries, [`createSimplexCache`](createSimplexCache.md) for the reusable separating-simplex cache, and [`getColliderPose`](getColliderPose.md) for poses read back from a world.

[`shapeDistance`](shapeDistance.md) · [`castShapePair`](castShapePair.md) · [`timeOfImpact`](timeOfImpact.md) · [`createSimplexCache`](createSimplexCache.md) · [`getColliderPose`](../world/getColliderPose.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L232`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L232)

<!-- END GENERATED -->
