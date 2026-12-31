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

- `target` is a `ShapePose`: a shape descriptor plus an optional world position and rotation. The shape stays fixed; only the ray moves, measured from `origin` along `direction`.
- `direction` accepts a displacement or a velocity: it is normalized internally, and `timeOfImpact = distance / |direction|` is the ray parameter `t` of `origin + direction * t`. Metres for a displacement, seconds for a velocity in m/s.
- `maxTimeOfImpact` bounds the parameter inclusively and defaults to `Infinity`. A hit at exactly the limit is returned, including a touch at limit `0`; a hit beyond it returns `undefined`.
- The hit reports `distance` in metres along the normalized direction, `point` and `normal` as world xyz triples even for 2-D shapes, and `timeOfImpact`.
- The `normal` is the outward surface normal at the entry point, so it points against the ray. A ray from a strictly interior origin under the default `physjs` convention hits at `timeOfImpact` 0 with the normal `-direction`.
- `options.solid` defaults to true. With `solid: false` an interior origin finds the first forward exit instead, with the normal facing the ray origin; a ray directed into a half-space interior has no exit and returns `undefined`.
- `options.features` adds `feature` and `localPoint`, where `localPoint` is the hit in the shape's local frame. Balls, boxes and capsules report face features; boxes use Rapier's face numbering, where positive ids start at three.
- `options.rayConvention` of `'rapier'` matches Rapier's face numbers and its interior normals for boxes, balls and capsules: an interior ball reports the radial outward normal, an interior box reports the zero normal with the exit face id.
- Throws `TypeError` for a non-boolean `features` or `solid`, or an origin/direction whose length differs from the shape dimension; `RangeError` for a zero direction, a non-finite component, a negative or non-number `maxTimeOfImpact`, an invalid `rayConvention`, or an invalid shape descriptor. Directions with magnitude below 1e-150 or above 1e150 are rescaled before normalization, so parameters such as 3e200 work exactly; a `timeOfImpact` that overflows to `Infinity` returns `undefined`.

### TypeScript signatures

```ts
function castRayOnShape(target: ShapePose, origin: NumericInput, direction: NumericInput, maxTimeOfImpact?: number, options?: SurfaceRayOptions): ShapeRayHit | undefined
```

## Examples

Additional imports for these examples

```ts
import { castRayOnShape, createWorld, addBody, addCollider, raycast } from '@danielsimonjr/physjs';
```

### Basic Examples

A unit ray from the origin enters a circle centred at (4, 0) after 3 m on its -x face.

**In[1]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
console.log(JSON.stringify(castRayOnShape(circle, [0, 0], [1, 0])));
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
console.log(hit.timeOfImpact, hit.distance);
console.log(castRayOnShape(circle, [0, 0], [6, 0], 0.4999999999));
```
**Out[2]=**
```text
0.5 3
undefined
```

### Scope

The same query in 3-D: a unit ray meets a sphere centred at (10, 0, 0) after 9 m, with world xyz witnesses.

**In[3]:=**
```ts
const hit = castRayOnShape(
  { shape: { type: 'sphere', radius: 1 }, position: [10, 0, 0] },
  [0, 0, 0], [1, 0, 0]
);
console.log(JSON.stringify({ timeOfImpact: hit.timeOfImpact, point: hit.point, normal: hit.normal }));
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
console.log(JSON.stringify({ feature: hit.feature, localPoint: hit.localPoint, point: hit.point }));
```
**Out[4]=**
```text
{"feature":{"type":"face","id":0},"localPoint":[-1,0,0],"point":[3,0,0]}
```

Under the rapier convention a solid box hit from its interior reports the zero normal and the exit face id 4.

**In[5]:=**
```ts
const box = { shape: { type: 'rectangle', halfExtents: [1, 0.75] } };
const hit = castRayOnShape(box, [-0.9, 0], [1, 0.5], 0, {
  features: true,
  rayConvention: 'rapier',
});
console.log(hit.timeOfImpact, JSON.stringify(hit.normal), JSON.stringify(hit.feature));
```
**Out[5]=**
```text
0 [0,0,0] {"type":"face","id":4}
```

### Properties and Relations

The standalone cast agrees with the scene raycast on the same collider.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const scene = raycast(world, [0, 0], [1, 0], 10);
const shape = castRayOnShape(
  { shape: { type: 'circle', radius: 1 }, position: [4, 0] },
  [0, 0], [1, 0]
);
console.log(scene.distance, shape.distance);
```
**Out[6]=**
```text
3 3
```

A ray from inside a circle hits at time 0 with the normal back along the ray; the rapier convention swaps it to the radial outward normal, and solid:false asks for the exit instead.

**In[7]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const inside = castRayOnShape(circle, [3.5, 0], [2, 0], 0);
console.log(inside.timeOfImpact, JSON.stringify(inside.normal));
const rapier = castRayOnShape(circle, [3.5, 0], [2, 0], 0, { rayConvention: 'rapier' });
console.log(JSON.stringify(rapier.normal));
console.log(castRayOnShape(circle, [3.5, 0], [2, 0], 0, { solid: false }));
```
**Out[7]=**
```text
0 [-1,0,0]
[1,0,0]
undefined
```

A ray directed into a half-space interior has no exit; the ray out of the solid crosses the surface after 2 m, or 0.5 s at 4 m/s.

**In[8]:=**
```ts
const plane = { shape: { type: 'halfSpace2d', normal: [0, 1] }, position: [0, 2] };
console.log(castRayOnShape(plane, [0, 0], [0, 4], 0.5, { solid: false }).timeOfImpact);
console.log(castRayOnShape(plane, [0, 0], [0, -1], 1, { solid: false }));
```
**Out[8]=**
```text
0.5
undefined
```

Extreme direction lengths are pre-scaled, so a tiny direction gives a huge but finite parameter and it caps at undefined only past the numeric range.

**In[9]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
console.log(castRayOnShape(circle, [0, 0], [1e-200, 0]).timeOfImpact);
console.log(castRayOnShape(circle, [0, 0], [1e200, 0]).timeOfImpact);
console.log(castRayOnShape(circle, [0, 0], [1e-320, 0]));
```
**Out[9]=**
```text
3e+200
3e-200
undefined
```

### Possible Issues

A ray that passes beside the shape returns undefined, not a rejection.

**In[10]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
console.log(castRayOnShape(circle, [0, 0], [0, 1]));
```
**Out[10]=**
```text
undefined
```

Malformed input throws before any query work: zero or non-finite directions, a direction of the wrong length, a bad limit, and bad options.

**In[11]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name);
  }
};
attempt(() => castRayOnShape(circle, [0, 0], [0, 0]));
attempt(() => castRayOnShape(circle, [0, 0], [1]));
attempt(() => castRayOnShape(circle, [0, 0], [NaN, 0]));
attempt(() => castRayOnShape(circle, [0, 0], [1, 0], -1));
attempt(() => castRayOnShape(circle, [0, 0], [1, 0], 1, { solid: 0 }));
attempt(() => castRayOnShape(circle, [0, 0], [1, 0], 1, { rayConvention: 'none' }));
```
**Out[11]=**
```text
RangeError
TypeError
RangeError
RangeError
TypeError
RangeError
```

## See Also

See [`raycast`](raycast.md) for the same query against colliders in a world, [`projectPointOnShape`](projectPointOnShape.md) for the closest-surface projection, [`shapeDistance`](shapeDistance.md) for the pair distance query, [`castShapePair`](castShapePair.md) for a velocity sweep of two shapes, and [`SurfaceRayOptions`](SurfaceRayOptions.md) for the option fields.

[`raycast`](raycast.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`shapeDistance`](shapeDistance.md) · [`castShapePair`](castShapePair.md) · [`SurfaceRayOptions`](SurfaceRayOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L133`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L133)

<!-- END GENERATED -->
