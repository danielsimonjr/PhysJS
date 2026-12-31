[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPoint

# projectPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:629`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L629)

**Usage**

```ts
projectPoint(world, point, filter?)
```

`projectPoint(world, point, filter?)` returns the closest point on the nearest scene collider, measured on the closed solid by default, with the surface `point`, the unit outward `normal` and an `inside` flag, or `undefined` when no live collider passes the `filter`.

## Import

```ts
import { projectPoint } from '@danielsimonjr/physjs';
```

## Details

- Solid mode (the default, and every `solid` other than `false`) measures the point against every collider core through the same GJK/EPA narrowphase that `findContacts` and `pointQuery` use, with the point entering as a radius-0 core. Outside a solid, `distance` is the surface gap in metres, `point` is the closest surface point in world metres and `normal` is the unit outward surface normal, pointing from the surface toward the query point.
- A point inside or exactly on the boundary reports `inside: true`, `distance: 0`, `point: <the query point echoed back, padded to three components in a 2-D world>` and `normal: [0, 0, 0]`. The boundary touch belongs to `inside`, matching the closed-solid containment rule `separation <= 0` that `pointQuery` applies.
- Candidates stream in collider-handle order through the `QueryFilter` (`flags` bitmask of `QueryFilterFlags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types`, `predicate`); sensors are included by default and disabled colliders never count. A strictly smaller `distance` replaces the current best, so equal distances keep the collider with the lowest handle; because every interior point reads `distance` 0, deep interiors keep the first candidate in handle order.
- `solid: false` searches the nearest surface by absolute distance instead, delegating to `projectPointAndGetFeature`: inside a solid the result is the closest boundary point with a real outward `normal` and a negative `signedDistance` (the signed depth in metres), and the result carries a `feature` and a shape-space `localPoint`. This is the only mode that reports how deep inside a point sits.
- `filter` doubles as the option bag: a `solid` key that is present and not boolean throws `TypeError: solid must be boolean`; `solid: undefined` behaves like solid mode. `point` is read by `readWorldVector`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world, plain array or typed array. A wrong length throws `TypeError: point must be an array of N numbers` and a non-finite component throws `RangeError: point[i] must be a finite number`.
- Companions: `projectPointAndGetFeature` is the surface search this call delegates to and always returns a `FeatureProjection`; `projectPointOnShape` projects against one shape with no scene; `pointQuery` answers the containment question the `inside` flag agrees with; `visitPointHits` streams the same containment sequence; `createQueryIndex(world).projectPoint` reproduces the results from an index that needs `refresh()` after geometry edits.
- The call reads the scene only, mutates nothing and needs no `step`, so a freshly built world is queryable at once; result objects are fresh, so they can be kept across pose edits.

### TypeScript signatures

```ts
function projectPoint(world: World, point: NumericInput, filter?: ProjectionOptions): PointProjection | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, projectPoint, projectPointAndGetFeature } from '@danielsimonjr/physjs';
```

### Basic Examples

A unit sphere at the origin: an exterior point keeps the gap, the surface point and the outward normal; an interior point folds onto distance 0 with a zero normal.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(projectPoint(world, [1.5, 0, 0])));
console.log(JSON.stringify(projectPoint(world, [0.5, 0, 0])));
```
**Out[1]=**
```text
{"collider":1,"body":0,"distance":0.5,"inside":false,"point":[1,0,0],"normal":[1,0,0]}
{"collider":1,"body":0,"distance":0,"inside":true,"point":[0.5,0,0],"normal":[0,0,0]}
```

In a 2-D world the point is `[x, y]`, the interior point echoes back padded to `[x, y, 0]`, and the exterior result steps straight to the nearest face or corner.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [12, 6] }, density: 1 });
console.log(JSON.stringify(projectPoint(world, [2, 2])));
console.log(JSON.stringify(projectPoint(world, [14, 0])));
const corner = projectPoint(world, [15, 10]);
console.log(corner.distance);
console.log(JSON.stringify(corner.point));
```
**Out[2]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[2,2,0],"normal":[0,0,0]}
{"collider":1,"body":0,"distance":2,"inside":false,"point":[12,0,0],"normal":[1,0,0]}
5
[12,6,0]
```

### Scope

In a sensor-only scene the sensor counts by default and drops out under `excludeSensors`, leaving no candidate and returning `undefined`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const zone = addBody(world, { type: 'static' });
addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
console.log(JSON.stringify(projectPoint(world, [2, 0, 0])));
console.log(JSON.stringify(projectPoint(world, [2, 0, 0], { excludeSensors: true })));
```
**Out[3]=**
```text
{"collider":1,"body":0,"distance":1,"inside":false,"point":[1,0,0],"normal":[1,0,0]}
undefined
```

Nested solids: solid mode reads 0 on the nearest first candidate, while `solid: false` reaches for the inner boundary the query point sits closest to.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 10 }, density: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const p = [0, 0.75, 0];
console.log(JSON.stringify(projectPoint(world, p)));
console.log(JSON.stringify(projectPoint(world, p, { solid: false })));
```
**Out[4]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[0,0.75,0],"normal":[0,0,0]}
{"feature":{"type":"face","id":0},"localPoint":[0,1,0],"point":[0,1,0],"normal":[0,1,0],"signedDistance":-0.25,"distance":0.25,"inside":true,"collider":2,"body":0}
```

### Properties and Relations

For an exterior point the solid search and the surface search (`projectPointAndGetFeature`) agree on distance, inside, point and normal; the surface search adds the feature and shape-space localPoint.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 1 });
const p = [2, 0.5, 0.25];
const solidHit = projectPoint(world, p);
const surfaceHit = projectPointAndGetFeature(world, p);
console.log(JSON.stringify(solidHit));
console.log(JSON.stringify(surfaceHit));
console.log(
  Math.abs(solidHit.distance - surfaceHit.distance) < 1e-12 &&
  solidHit.inside === surfaceHit.inside &&
  solidHit.point.every((x, i) => Math.abs(x - surfaceHit.point[i]) < 1e-12) &&
  solidHit.normal.every((x, i) => Math.abs(x - surfaceHit.normal[i]) < 1e-12)
);
```
**Out[5]=**
```text
{"collider":1,"body":0,"distance":1,"inside":false,"point":[1,0.5,0.25],"normal":[1,0,0]}
{"feature":{"type":"face","id":0},"localPoint":[1,0.5,0.25],"point":[1,0.5,0.25],"normal":[1,0,0],"signedDistance":1,"distance":1,"inside":false,"collider":1,"body":0}
true
```

Equal distances keep the collider with the lowest handle; excluding it through `excludeCollider` flips the answer to the next equally close collider.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [-3.5, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const other = addBody(world, { type: 'static', position: [3.5, 0] });
addCollider(world, other, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(JSON.stringify(projectPoint(world, [0, 0])));
console.log(JSON.stringify(projectPoint(world, [0, 0], { excludeCollider: 1 })));
```
**Out[6]=**
```text
{"collider":1,"body":0,"distance":2.5,"inside":false,"point":[-2.5,0,0],"normal":[1,0,0]}
{"collider":2,"body":1,"distance":2.5,"inside":false,"point":[2.5,0,0],"normal":[-1,0,0]}
```

### Possible Issues

A non-boolean `solid`, a non-finite coordinate and a wrong point length each throw with the offending input named.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
try {
  projectPoint(world, [0, 0, 0], { solid: 0 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  projectPoint(world, [0, 0, 0], { solid: null });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  projectPoint(world, [0, NaN, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  projectPoint(world, [0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
TypeError: solid must be boolean
TypeError: solid must be boolean
RangeError: point[1] must be a finite number; got NaN
TypeError: point must be an array of 3 numbers; got [0,0]
```

Solid mode hides depth: every interior point, deep or shallow, reads distance 0 with a zero normal. Use `solid: false` for the signed depth to the boundary.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [-3.5, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(JSON.stringify(projectPoint(world, [-2.75, 0])));
console.log(JSON.stringify(projectPoint(world, [-2.75, 0], { solid: false })));
```
**Out[8]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[-2.75,0,0],"normal":[0,0,0]}
{"feature":{"type":"face","id":0},"localPoint":[1,0,0],"point":[-2.5,0,0],"normal":[1,0,0],"signedDistance":-0.25,"distance":0.25,"inside":true,"collider":1,"body":0}
```

## See Also

See [`projectPointAndGetFeature`](projectPointAndGetFeature.md) for the surface search with feature and signed depth, [`pointQuery`](pointQuery.md) for the containment query the `inside` flag agrees with, [`visitPointHits`](visitPointHits.md) for the streaming containment form, and [`createQueryIndex`](createQueryIndex.md) for the indexed wrapper.

[`projectPointAndGetFeature`](projectPointAndGetFeature.md) · [`pointQuery`](pointQuery.md) · [`visitPointHits`](visitPointHits.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L629`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L629)

<!-- END GENERATED -->
