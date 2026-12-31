[PhysJS Reference](../../index.md) / [Collision](index.md) / castRayOnShape

# castRayOnShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:133`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L133)

**Usage**

```ts
castRayOnShape(target, origin, direction, maxTimeOfImpact?, options?)
```

`castRayOnShape(target, origin, direction, maxTimeOfImpact?, options?)` intersects a ray with one independently placed shape without creating a world and returns the first surface hit with `distance`, world `point`, `normal` and `timeOfImpact`, or `undefined` when the ray misses or the hit lies beyond `maxTimeOfImpact`.

## Import

```ts
import { castRayOnShape } from '@danielsimonjr/physjs';
```

## Details

- `target` is a `ShapePose`: a shape descriptor plus an optional world `position` and `rotation`, which default to the origin and the identity. `rotation` is `[angle]` in radians about +z for a 2-D shape, or a `[w, x, y, z]` quaternion for a 3-D shape. The quaternion must be nonzero and is normalized. The shape stays fixed; only the ray moves, measured from `origin` along `direction`.
- `direction` accepts a displacement or a velocity: it is normalized internally, and `timeOfImpact = distance / |direction|` is the ray parameter `t` of `origin + direction * t`. The parameter is in seconds for a velocity in m/s. It is a dimensionless fraction of the vector for a displacement in metres.
- `maxTimeOfImpact` bounds the parameter inclusively and defaults to `Infinity`. A hit at exactly the limit is returned, including a touch at limit `0`; a hit beyond it returns `undefined`.
- The hit reports `distance` in metres along the normalized direction, `point` and `normal` as world xyz triples even for 2-D shapes, and `timeOfImpact`.
- For a ray that starts outside, `normal` is the outward unit surface normal at the entry point, so it points against the ray. A two-sided `segment2d` or `triangle` reports the normal of the side that faces the ray. A ray from a strictly interior origin under the default `physjs` convention hits at `timeOfImpact` 0 with the normal `-direction` (normalized).
- `options.solid` defaults to true. With `solid: false` an interior origin finds the first forward exit instead, with the normal facing the ray origin; a ray directed into a half-space interior has no exit and returns `undefined`.
- `options.features` adds `feature` and `localPoint`, where `localPoint` is the hit in the shape's local frame. Under the default convention a solid hit from a strictly interior origin has neither field, because it is not on the boundary. The default face ids of a rectangle or box count the positive faces first (+x is 0, +y is 1), then the negative faces. A hit on an edge or a corner can report an `edge` or `vertex` feature.
- `options.rayConvention: 'rapier'` changes boxes, rectangles, balls and capsules only. With `features`, each hit is a `face`. The face id of a box or rectangle is the axis number for a negative face and the axis number plus 3 for a positive face; the id of a ball or capsule is 0. For a solid hit from a strictly interior origin, a ball reports the unit normal toward its centre (zero at the centre itself), and a box or capsule reports the zero normal. The box face id is then the face through which the ray would leave.
- Throws `TypeError` for a non-boolean `features` or `solid`, for an `origin` or `direction` whose length differs from the shape dimension, and for a component that is not a number. Throws `RangeError` for a zero direction, a direction whose length overflows, a non-finite component, a `maxTimeOfImpact` that is negative, `NaN` or not a number, and an invalid `rayConvention`. An invalid shape descriptor throws `RangeError` for an unknown type or a value out of range, and `TypeError` for an unknown field or a parameter of the wrong type or length.
- A direction whose largest component is below 1e-150 or above 1e150 is rescaled before normalization, so very large and very small parameters stay accurate. A `timeOfImpact` that overflows to `Infinity` returns `undefined`.

### TypeScript signatures

```ts
function castRayOnShape(target: ShapePose, origin: NumericInput, direction: NumericInput, maxTimeOfImpact?: number, options?: SurfaceRayOptions): ShapeRayHit | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { castRayOnShape, createWorld, addBody, addCollider, raycast } from '@danielsimonjr/physjs';
```

### Basic Examples

A unit ray from the origin enters a circle centred at (4, 0) after 3 m on its -x side.

**In[1]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const json = JSON.stringify(castRayOnShape(circle, [0, 0], [1, 0]));
assert.deepEqual(JSON.parse(json), { distance: 3, point: [3, 0, 0], normal: [-1, 0, 0], timeOfImpact: 3 });
console.log(json);
```
**Out[1]=**
```text
{"distance":3,"point":[3,0,0],"normal":[-1,0,0],"timeOfImpact":3}
```

The direction is a velocity of 6 m/s, so the 3 m gap closes after 0.5 s; the limit is inclusive and 0.4999999999 s misses.

**In[2]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const hit = castRayOnShape(circle, [0, 0], [6, 0], 0.5);
assert.equal(hit.timeOfImpact, 0.5);
assert.equal(hit.distance, 3);
console.log(hit.timeOfImpact, hit.distance);
const early = castRayOnShape(circle, [0, 0], [6, 0], 0.4999999999);
assert.equal(early, undefined);
console.log(early);
```
**Out[2]=**
```text
0.5 3
undefined
```

### Scope

The same query in 3-D: a unit ray meets a sphere centred at (10, 0, 0) after 9 m, with a world xyz point and normal.

**In[3]:=**
```ts
const hit = castRayOnShape(
  { shape: { type: 'sphere', radius: 1 }, position: [10, 0, 0] },
  [0, 0, 0], [1, 0, 0]
);
const json = JSON.stringify({ timeOfImpact: hit.timeOfImpact, point: hit.point, normal: hit.normal });
assert.deepEqual(JSON.parse(json), { timeOfImpact: 9, point: [9, 0, 0], normal: [-1, 0, 0] });
console.log(json);
```
**Out[3]=**
```text
{"timeOfImpact":9,"point":[9,0,0],"normal":[-1,0,0]}
```

With features the hit also identifies the surface feature and the hit in the shape's local frame.

**In[4]:=**
```ts
const hit = castRayOnShape(
  { shape: { type: 'circle', radius: 1 }, position: [4, 0] },
  [0, 0], [1, 0], 5, { features: true }
);
const json = JSON.stringify({ feature: hit.feature, localPoint: hit.localPoint, point: hit.point });
assert.deepEqual(JSON.parse(json), { feature: { type: 'face', id: 0 }, localPoint: [-1, 0, 0], point: [3, 0, 0] });
console.log(json);
```
**Out[4]=**
```text
{"feature":{"type":"face","id":0},"localPoint":[-1,0,0],"point":[3,0,0]}
```

The two conventions number box faces differently: the +x face is 0 by default and 3 under the rapier convention. A default hit from a strictly interior origin has no feature.

**In[5]:=**
```ts
const box = { shape: { type: 'rectangle', halfExtents: [1, 0.75] } };
const standard = castRayOnShape(box, [3, 0], [-1, 0], 5, { features: true });
const rapier = castRayOnShape(box, [3, 0], [-1, 0], 5, { features: true, rayConvention: 'rapier' });
const interior = castRayOnShape(box, [0, 0], [1, 0], 5, { features: true });
assert.equal(standard.feature.id, 0);
assert.equal(rapier.feature.id, 3);
assert.equal(interior.timeOfImpact, 0);
assert.equal(interior.feature, undefined);
assert.equal(interior.localPoint, undefined);
console.log(standard.feature.id, rapier.feature.id, interior.feature);
```
**Out[5]=**
```text
0 3 undefined
```

Under the rapier convention a solid box hit from its interior reports the zero normal and the exit face id 4, which is the +y face.

**In[6]:=**
```ts
const box = { shape: { type: 'rectangle', halfExtents: [1, 0.75] } };
const hit = castRayOnShape(box, [-0.9, 0], [1, 0.5], 0, {
  features: true,
  rayConvention: 'rapier',
});
assert.equal(hit.timeOfImpact, 0);
assert.ok(hit.normal.every((x) => Math.abs(x) === 0));
assert.deepEqual(hit.feature, { type: 'face', id: 4 });
console.log(hit.timeOfImpact, JSON.stringify(hit.normal), JSON.stringify(hit.feature));
```
**Out[6]=**
```text
0 [0,0,0] {"type":"face","id":4}
```

### Properties and Relations

The standalone cast agrees with the scene raycast on the same collider: both report 3 m.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const scene = raycast(world, [0, 0], [1, 0], 10);
const shape = castRayOnShape(
  { shape: { type: 'circle', radius: 1 }, position: [4, 0] },
  [0, 0], [1, 0]
);
assert.equal(scene.distance, 3);
assert.equal(shape.distance, 3);
console.log(scene.distance, shape.distance);
```
**Out[7]=**
```text
3 3
```

A ray from inside a circle hits at time 0 with the normal back along the ray. The rapier convention reports the normal toward the centre instead. With `solid: false` the cast looks for the exit, 1.5 m ahead at time 0.75, so the limit 0 gives `undefined`.

**In[8]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const plain = (v) => JSON.parse(JSON.stringify(v));
const inside = castRayOnShape(circle, [3.5, 0], [2, 0], 0);
assert.equal(inside.timeOfImpact, 0);
assert.deepEqual(plain(inside.normal), [-1, 0, 0]);
console.log(inside.timeOfImpact, JSON.stringify(inside.normal));
const rapier = castRayOnShape(circle, [3.5, 0], [2, 0], 0, { rayConvention: 'rapier' });
assert.deepEqual(plain(rapier.normal), [1, 0, 0]);
console.log(JSON.stringify(rapier.normal));
const exit = castRayOnShape(circle, [3.5, 0], [2, 0], 1, { solid: false });
assert.ok(Math.abs(exit.distance - 1.5) < 1e-12);
assert.ok(Math.abs(exit.timeOfImpact - 0.75) < 1e-12);
const capped = castRayOnShape(circle, [3.5, 0], [2, 0], 0, { solid: false });
assert.equal(capped, undefined);
console.log(capped);
```
**Out[8]=**
```text
0 [-1,0,0]
[1,0,0]
undefined
```

The origin is 2 m inside a half-space. With `solid: false` a ray toward the surface leaves the solid after 2 m, or 0.5 s at 4 m/s. A ray directed into the interior has no exit.

**In[9]:=**
```ts
const plane = { shape: { type: 'halfSpace2d', normal: [0, 1] }, position: [0, 2] };
const exit = castRayOnShape(plane, [0, 0], [0, 4], 0.5, { solid: false });
assert.equal(exit.timeOfImpact, 0.5);
assert.ok(Math.abs(exit.distance - 2) < 1e-12);
console.log(exit.timeOfImpact);
const inward = castRayOnShape(plane, [0, 0], [0, -1], 1, { solid: false });
assert.equal(inward, undefined);
console.log(inward);
```
**Out[9]=**
```text
0.5
undefined
```

Extreme direction lengths are rescaled, so a direction of length 1e-200 gives the finite parameter 3e200 and a length of 1e200 gives 3e-200. A length of 1e-320 overflows the parameter, so the result is `undefined`.

**In[10]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const tiny = castRayOnShape(circle, [0, 0], [1e-200, 0]).timeOfImpact;
const huge = castRayOnShape(circle, [0, 0], [1e200, 0]).timeOfImpact;
const overflow = castRayOnShape(circle, [0, 0], [1e-320, 0]);
assert.equal(tiny, 3e200);
assert.equal(huge, 3e-200);
assert.equal(overflow, undefined);
console.log(tiny);
console.log(huge);
console.log(overflow);
```
**Out[10]=**
```text
3e+200
3e-200
undefined
```

### Possible Issues

A ray that passes beside the shape returns `undefined`; it does not throw.

**In[11]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const miss = castRayOnShape(circle, [0, 0], [0, 1]);
assert.equal(miss, undefined);
console.log(miss);
```
**Out[11]=**
```text
undefined
```

Malformed input throws before the intersection test: zero or non-finite directions, a direction of the wrong length, a bad limit, and bad options.

**In[12]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const errors = [];
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
    console.log(e.name);
  }
};
attempt(() => castRayOnShape(circle, [0, 0], [0, 0]));
attempt(() => castRayOnShape(circle, [0, 0], [1]));
attempt(() => castRayOnShape(circle, [0, 0], [NaN, 0]));
attempt(() => castRayOnShape(circle, [0, 0], [1, 0], -1));
attempt(() => castRayOnShape(circle, [0, 0], [1, 0], 1, { solid: 0 }));
attempt(() => castRayOnShape(circle, [0, 0], [1, 0], 1, { rayConvention: 'none' }));
assert.deepEqual(errors, [
  'RangeError: direction must not be the zero vector',
  'TypeError: direction must be an array of 2 numbers; got [1]',
  'RangeError: direction[0] must be a finite number; got NaN',
  'RangeError: maxTimeOfImpact must be non-negative',
  'TypeError: solid must be boolean',
  'RangeError: invalid rayConvention',
]);
```
**Out[12]=**
```text
RangeError
TypeError
RangeError
RangeError
TypeError
RangeError
```

## See Also

See [`raycast`](raycast.md) for the ray query against colliders in a world, where the limit is a distance in metres, [`projectPointOnShape`](projectPointOnShape.md) for the closest-surface projection, [`shapeDistance`](shapeDistance.md) for the pair distance query, [`castShapePair`](castShapePair.md) for a velocity sweep of two shapes, and [`SurfaceRayOptions`](SurfaceRayOptions.md) for the option fields.

[`raycast`](raycast.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`shapeDistance`](shapeDistance.md) · [`castShapePair`](castShapePair.md) · [`SurfaceRayOptions`](SurfaceRayOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L133`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L133)

<!-- END GENERATED -->
