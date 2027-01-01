[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeDistance

# shapeDistance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:206`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/shape-pair.ts#L206)

**Usage**

```ts
shapeDistance(a, b, options?)
```

`shapeDistance(a, b, options?)` measures two freely placed convex shapes without constructing a world and returns the unsigned distance, the signed separation, the unit normal from A toward B and one witness point on each shape.

## Import

```ts
import { shapeDistance } from '@danielsimonjr/physjs';
```

## Details

- `distance` and `separation` are in metres. `pointA` and `pointB` are world points in metres, and `normal` is a dimensionless world direction. `distance` is `Math.max(0, separation)`: exactly zero when the pair penetrates; `separation` is the signed gap, so the penetration depth is `-separation`.
- `pointB - pointA` equals `normal * separation` to within rounding, and `normal` is a unit vector from A toward B. A swap of the arguments does not change the distance. When the closest points are unique, it negates `normal` and swaps the witnesses. Parallel faces, edges or capsules have more than one closest pair, so a swap can give other points. Coincident cores are an exception, for example concentric circles or the same shape at the same pose. They have no unique normal, so a swap need not negate it; concentric circles report `[0, 1]` in both orders.
- Each argument is a `ShapePose`: a shape descriptor, an optional world `position` (metres, defaults to the origin) and an optional `rotation` (`[angle]` in radians about +z in 2-D, or a nonzero `[w, x, y, z]` quaternion in 3-D, which is normalized; defaults to the identity). Both shapes must share the dimension: two 2-D shapes or two 3-D shapes.
- Two half-spaces throw `RangeError`, because the pair has no finite witnesses. One half-space against a bounded shape is valid.
- `useRadii` defaults to `true` and includes both sweep radii. Set it to `false` to measure the cores, for example a capsule's centre segment and a sphere's centre point. The witnesses are then on the cores.
- `cache` accepts a `SimplexCache` from `createSimplexCache()` and reuses the separating simplex across successive queries. New poses can reuse the simplex; a change of geometry starts a fresh search. Two circles, two 3-D spheres or capsules, and a pair with a half-space do not need a simplex, so they save none. A call that throws leaves the cache unchanged.
- Throws `TypeError` for a non-boolean `useRadii`, a vector whose length does not match the dimension, or a `cache` that `createSimplexCache()` did not make; throws `RangeError` for mismatched dimensions, two half-spaces, a zero quaternion, or any non-finite coordinate.
- Companions: [`shapeContact`](shapeContact.md) adds local witnesses in both shape frames and a prediction gate; [`timeOfImpact`](timeOfImpact.md) sweeps shapes that translate and rotate independently; [`castShapePair`](castShapePair.md) sweeps fixed-orientation shapes with velocities in seconds.

### TypeScript signatures

```ts
function shapeDistance(a: ShapePose, b: ShapePose, options?: ShapeDistanceOptions): ShapeDistance
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSimplexCache, shapeContact, shapeDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

Two circles of radius 0.5 m with centres 3 m apart are 2 m apart, with witnesses on the boundary of each circle.

**In[1]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: { type: 'circle', radius: 0.5 }, position: [3, 0] };
const json = JSON.stringify(shapeDistance(a, b));
assert.deepEqual(JSON.parse(json), { distance: 2, separation: 2, normal: [1, 0], pointA: [0.5, 0], pointB: [2.5, 0] });
console.log(json);
```
**Out[1]=**
```text
{"distance":2,"separation":2,"normal":[1,0],"pointA":[0.5,0],"pointB":[2.5,0]}
```

With `useRadii: false` the same call measures the cores: the centre point of the circle against the centre segment of the capsule, which lies along the local y axis. The difference is the sum of the radii, 0.6 m.

**In[2]:=**
```ts
const cap = { type: 'capsule2d', radius: 0.4, halfHeight: 0.5 };
const ball = { type: 'circle', radius: 0.2 };
const a = { shape: cap };
const b = { shape: ball, position: [0, 2] };
const cores = shapeDistance(a, b, { useRadii: false });
const surfaces = shapeDistance(a, b, { useRadii: true });
assert.ok(Math.abs(cores.distance - 1.5) < 1e-12);
assert.ok(Math.abs(surfaces.distance - 0.9) < 1e-12);
console.log(cores.distance.toFixed(6), surfaces.distance.toFixed(6));
```
**Out[2]=**
```text
1.500000 0.900000
```

### Scope

The same query in 3-D needs no world and reports full 3-component witnesses.

**In[3]:=**
```ts
const a = { shape: { type: 'sphere', radius: 0.5 } };
const b = { shape: { type: 'sphere', radius: 0.5 }, position: [8, 0, 0] };
const json = JSON.stringify(shapeDistance(a, b));
assert.deepEqual(JSON.parse(json), { distance: 7, separation: 7, normal: [1, 0, 0], pointA: [0.5, 0, 0], pointB: [7.5, 0, 0] });
console.log(json);
```
**Out[3]=**
```text
{"distance":7,"separation":7,"normal":[1,0,0],"pointA":[0.5,0,0],"pointB":[7.5,0,0]}
```

A `SimplexCache` from `createSimplexCache()` is shared between successive queries of the same pair without changing the results. The second query starts from the saved simplex, so its statistics count 1 warm start.

**In[4]:=**
```ts
const a = { shape: { type: 'rectangle', halfExtents: [0.5, 2] } };
const b = { shape: { type: 'circle', radius: 0.25 }, position: [2, 0] };
const cache = createSimplexCache();
const first = shapeDistance(a, b, { cache });
const second = shapeDistance(a, b, { cache });
assert.equal(first.distance, 1.25);
assert.equal(second.distance, 1.25);
assert.equal(cache.stats.warmStarts, 1);
console.log(first.distance, second.distance, cache.stats.warmStarts);
```
**Out[4]=**
```text
1.25 1.25 1
```

### Properties and Relations

The reversed call solves the same contact with the normal negated and the witnesses swapped.

**In[5]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: { type: 'circle', radius: 0.5 }, position: [3, 0] };
const reverse = shapeDistance(b, a);
const json = JSON.stringify({ normal: reverse.normal, pointA: reverse.pointA, pointB: reverse.pointB });
assert.equal(shapeDistance(a, b).distance, 2);
assert.equal(reverse.distance, 2);
assert.deepEqual(JSON.parse(json), { normal: [-1, 0], pointA: [2.5, 0], pointB: [0.5, 0] });
console.log(reverse.distance);
console.log(json);
```
**Out[5]=**
```text
2
{"normal":[-1,0],"pointA":[2.5,0],"pointB":[0.5,0]}
```

On a penetrating pair `distance` floors at exactly zero while `separation` stays signed; `pointB - pointA` still equals `normal` times `separation`.

**In[6]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.7 } };
const b = { shape: { type: 'circle', radius: 0.3 }, position: [0.85, 0] };
const hit = shapeDistance(a, b);
assert.equal(hit.distance, 0);
assert.ok(Math.abs(hit.separation + 0.15) < 1e-12);
hit.normal.forEach((n, i) => {
  assert.ok(Math.abs(hit.pointB[i] - hit.pointA[i] - n * hit.separation) < 1e-12);
});
console.log(hit.distance, hit.separation.toFixed(6));
console.log(JSON.stringify({
  gap: hit.pointB.map((x, i) => +(x - hit.pointA[i]).toFixed(6)),
  reach: hit.normal.map((n) => +(n * hit.separation).toFixed(6))
}));
```
**Out[6]=**
```text
0 -0.150000
{"gap":[-0.15,0],"reach":[-0.15,0]}
```

`shapeDistance` returns data for each valid pair; `shapeContact` returns a contact only when the separation is at most the prediction, and adds the local witnesses. The gap here is 2 m.

**In[7]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: { type: 'circle', radius: 0.5 }, position: [3, 0] };
const far = shapeContact(a, b, 1);
const near = shapeContact(a, b, 2.5);
assert.equal(shapeDistance(a, b).separation, 2);
assert.equal(far, undefined);
assert.equal(near.separation, 2);
console.log(far);
console.log(typeof near, near.separation.toFixed(6));
```
**Out[7]=**
```text
undefined
object 2.000000
```

### Possible Issues

Invalid pairs and options throw before any result is produced.

**In[8]:=**
```ts
const circle = { type: 'circle', radius: 1 };
const half = { type: 'halfSpace2d', normal: [0, 1] };
const sphere = { type: 'sphere', radius: 0.5 };
const messages = [];
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    messages.push(e.message);
    console.log(e.name);
  }
};
attempt(() => shapeDistance({ shape: half }, { shape: half }));
attempt(() => shapeDistance({ shape: circle }, { shape: sphere }));
attempt(() => shapeDistance({ shape: circle }, { shape: circle, position: [3, 0] }, { useRadii: null }));
attempt(() => shapeDistance({ shape: sphere }, { shape: sphere, rotation: [0, 0, 0, 0] }));
attempt(() => shapeDistance({ shape: circle }, { shape: circle, position: [Infinity, 0] }));
assert.deepEqual(messages, [
  'two half-spaces have no finite pair of witnesses',
  'both shapes must have the same dimension',
  'useRadii must be boolean',
  'rotation must be nonzero',
  'position[0] must be a finite number; got Infinity',
]);
```
**Out[8]=**
```text
RangeError
RangeError
TypeError
RangeError
RangeError
```

A just-touching pair can report a tiny positive round-off distance instead of exact zero, so test near-zero with a tolerance; on a penetrating pair `distance` is exactly zero and the depth is `-separation`.

**In[9]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.7 } };
const b = { shape: { type: 'circle', radius: 0.3 }, position: [0.85, 0] };
const hit = shapeDistance(a, b);
assert.equal(hit.distance, 0);
assert.ok(Math.abs(hit.separation + 0.15) < 1e-12);
console.log(hit.distance, hit.separation < 0);
const pulled = { ...b, position: [b.position[0] - hit.normal[0] * hit.separation, 0] };
const touch = shapeDistance(a, pulled);
assert.ok(touch.distance > 0 && touch.distance < 1e-12);
console.log(touch.distance, Math.abs(touch.separation) < 1e-6);
```
**Out[9]=**
```text
0 true
5.551115123125783e-17 true
```

## See Also

See [`shapeContact`](shapeContact.md) for the same pair query with local witnesses and a prediction gate, [`castShapePair`](castShapePair.md) for a velocity sweep in seconds, [`timeOfImpact`](timeOfImpact.md) for shapes that translate and rotate independently, [`createSimplexCache`](createSimplexCache.md) for the reusable warm start, [`castRayOnShape`](castRayOnShape.md) for a ray against one placed shape, and [`projectPointOnShape`](projectPointOnShape.md) for a boundary projection.

[`shapeContact`](shapeContact.md) · [`castShapePair`](castShapePair.md) · [`timeOfImpact`](timeOfImpact.md) · [`createSimplexCache`](createSimplexCache.md) · [`castRayOnShape`](castRayOnShape.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L206`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/shape-pair.ts#L206)

<!-- END GENERATED -->
