[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeDistance

# ShapeDistance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L63)

**Usage**

```ts
shapeDistance(a, b, options?)
```

`shapeDistance(a, b, options?)` measures two freely placed convex shapes without constructing a world and returns the unsigned distance, the signed separation, the unit normal from A toward B and one witness point on each shape.

## Import

```ts
import type { ShapeDistance } from '@danielsimonjr/physjs';
```

## Details

- Every field is in metres and world coordinates. `distance` is `Math.max(0, separation)`: exactly zero when the pair penetrates; `separation` is the signed gap, so the penetration depth is `-separation`.
- `pointB - pointA` equals `normal * separation`, and `normal` is a unit vector from A toward B. Swapping the arguments negates `normal` and swaps the witnesses; the distance does not change.
- Each argument is a `ShapePose`: a shape descriptor, an optional world `position` (metres, defaults to the origin) and an optional `rotation` (`[angle]` in 2-D or a `wxyz` quaternion in 3-D, defaults to identity). Both shapes must share the dimension: two 2-D shapes or two 3-D shapes.
- Two half-spaces throw `RangeError`, because the pair has no finite witnesses. One half-space against a closed shape is valid.
- `useRadii` defaults to `true` and includes both sweep radii. Set it to `false` to measure the cores, for example a capsule's centre segment and a sphere's centre point.
- `cache` accepts a `SimplexCache` from `createSimplexCache()` and reuses the separating simplex across successive queries of the same pair. The call validates shapes and options before the solve, so invalid input never publishes to the cache.
- Throws `TypeError` for a non-boolean `useRadii` or a vector whose length does not match the dimension; throws `RangeError` for mismatched dimensions, two half-spaces, a zero quaternion, or any non-finite coordinate.
- Companions: [`shapeContact`](shapeContact.md) adds local witnesses in both shape frames and a prediction gate; [`timeOfImpact`](timeOfImpact.md) sweeps independently rotating shapes; [`castShapePair`](castShapePair.md) sweeps fixed-orientation shapes with velocities in seconds.

### TypeScript signatures

```ts
interface ShapeDistance
```

## Public Members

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
import { createSimplexCache, shapeContact, shapeDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

Two circles of radius 0.5 m with centres 3 m apart are 2 m apart, with witnesses on the boundary of each circle.

**In[1]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: { type: 'circle', radius: 0.5 }, position: [3, 0] };
const hit = shapeDistance(a, b);
console.log(JSON.stringify(hit));
```
**Out[1]=**
```text
{"distance":2,"separation":2,"normal":[1,0],"pointA":[0.5,0],"pointB":[2.5,0]}
```

With `useRadii: false` the same call measures the cores: the point centre of the circle against the capsule centre segment.

**In[2]:=**
```ts
const cap = { type: 'capsule2d', radius: 0.4, halfHeight: 0.5 };
const ball = { type: 'circle', radius: 0.2 };
const a = { shape: cap };
const b = { shape: ball, position: [0, 2] };
const cores = shapeDistance(a, b, { useRadii: false });
const surfaces = shapeDistance(a, b, { useRadii: true });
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
const hit = shapeDistance(a, b);
console.log(JSON.stringify(hit));
```
**Out[3]=**
```text
{"distance":7,"separation":7,"normal":[1,0,0],"pointA":[0.5,0,0],"pointB":[7.5,0,0]}
```

A `SimplexCache` from `createSimplexCache()` is shared between successive queries of the same pair without changing the results.

**In[4]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: { type: 'circle', radius: 0.5 }, position: [3, 0] };
const cache = createSimplexCache();
const first = shapeDistance(a, b, { cache });
const second = shapeDistance(a, b, { cache });
console.log(first.distance, second.distance);
```
**Out[4]=**
```text
2 2
```

### Properties and Relations

The reversed call solves the same contact with the normal negated and the witnesses swapped.

**In[5]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: { type: 'circle', radius: 0.5 }, position: [3, 0] };
const hit = shapeDistance(a, b);
const reverse = shapeDistance(b, a);
console.log(reverse.distance);
console.log(JSON.stringify({ normal: reverse.normal, pointA: reverse.pointA, pointB: reverse.pointB }));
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

`shapeDistance` always returns data; `shapeContact` returns a contact only inside the prediction metres and adds the local witnesses.

**In[7]:=**
```ts
const a = { shape: { type: 'circle', radius: 0.5 } };
const b = { shape: { type: 'circle', radius: 0.5 }, position: [3, 0] };
console.log(shapeContact(a, b, 1));
const near = shapeContact(a, b, 2.5);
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
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name);
  }
};
attempt(() => shapeDistance({ shape: half }, { shape: half }));
attempt(() => shapeDistance({ shape: circle }, { shape: sphere }));
attempt(() => shapeDistance({ shape: circle }, { shape: circle, position: [3, 0] }, { useRadii: null }));
attempt(() => shapeDistance({ shape: sphere }, { shape: sphere, rotation: [0, 0, 0, 0] }));
attempt(() => shapeDistance({ shape: circle }, { shape: circle, position: [Infinity, 0] }));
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
console.log(hit.distance, hit.separation < 0);
const pulled = { ...b, position: [b.position[0] - hit.normal[0] * hit.separation, 0] };
const touch = shapeDistance(a, pulled);
console.log(touch.distance, Math.abs(touch.separation) < 1e-6);
```
**Out[9]=**
```text
0 true
5.551115123125783e-17 true
```

## See Also

See [`shapeContact`](shapeContact.md) for the same pair query with local witnesses and a prediction gate, [`castShapePair`](castShapePair.md) for a velocity sweep in seconds, [`timeOfImpact`](timeOfImpact.md) for independently rotating shapes, [`createSimplexCache`](createSimplexCache.md) for the reusable warm start, [`castRayOnShape`](castRayOnShape.md) for a ray against one placed shape, and [`projectPointOnShape`](projectPointOnShape.md) for a boundary projection.

[`shapeContact`](shapeContact.md) · [`castShapePair`](castShapePair.md) · [`timeOfImpact`](timeOfImpact.md) · [`createSimplexCache`](createSimplexCache.md) · [`castRayOnShape`](castRayOnShape.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L63)

<!-- END GENERATED -->
