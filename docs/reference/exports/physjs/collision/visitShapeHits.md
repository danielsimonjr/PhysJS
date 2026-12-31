[PhysJS Reference](../../index.md) / [Collision](index.md) / visitShapeHits

# visitShapeHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:729`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L729)

**Usage**

```ts
visitShapeHits(world, shape, origin, displacement, visitor, options?)
```

`visitShapeHits(world, shape, origin, displacement, visitor, options?)` casts the convex `shape` from `origin` over `displacement` and calls `visitor(hit)` once per collider's first swept hit in collider-handle order, returning `{ visited, accepted, maxFraction, stopped }`.

## Import

```ts
import { visitShapeHits } from '@danielsimonjr/physjs';
```

## Details

- `origin` and `displacement` are read as `[x, y, z]` triples in a 3-D world and `[x, y]` pairs in a 2-D world (plain arrays and typed arrays such as `Float64Array` both work); a wrong length throws `TypeError: origin must be an array of N numbers; got ...`, a non-finite component throws `RangeError: origin[k] must be a finite number; got ...`, and a wrong-dimension shape throws `RangeError: sphere is a 3-D shape; this world is 2-D`.
- `visitor` receives one `ShapeCastHit` per collider — `{ body, collider, point, shapePoint, normal, fraction, distance, initialOverlap }` — in collider-handle (creation) order, regardless of which collider is reached first along the path. `fraction` is the hit time from 0 to 1 of the displacement interval; `distance` is the length travelled by the pivot up to impact in metres, including any reversal (for a plain translation, `fraction * |displacement|`); `point` is the world-space witness on the obstacle surface, `shapePoint` the witness on the swept shape, and `normal` the unit obstacle-surface normal facing the incoming shape; all three are stored as triples with `z` forced to 0 in 2-D worlds.
- The callback has the same clipping rules as `visitRayHits`, including for non-linear motion (`tangents`, `trajectory`, `endRotation`): return `-1` to ignore the hit (counted in `visited` but not `accepted`), `0` to stop, `1` to continue, or a positive fraction to shorten the remaining search, so later candidates are only swept to that time bound. Fractions always refer to the full displacement interval in original time.
- The return value is the `CastVisit` `{ visited, accepted, maxFraction, stopped }`: `visited` counts callbacks including ignored hits, `accepted` counts callbacks that did not return `-1`, `maxFraction` is the remaining upper bound in original time — the smallest returned fraction, still 1 when nothing was accepted — and `stopped` is true only after a callback returned `0`.
- If the probe intersects a collider at time zero, the callback reports `fraction: 0`, `initialOverlap: true` and `distance: 0`; `skipInitial: true` drops time-zero hits including touches and penetrations. A visitor must be a function (`TypeError: visitor must be a function`) and every return must be `-1` or a fraction in `[0, 1]` — anything else throws `RangeError: visitor must return -1 or a fraction in [0, 1]` at the offending call.
- `options` extends `QueryFilter` (`flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types`, `predicate`) with the `CastOptions` knobs: `skipInitial`, `linearSlop` (positive clearance; cannot combine with `skin`), `skin` (stop this many metres before touching; must be finite and nonnegative), `canEncroach` (requires a translation with `linearSlop`), `pivot`, `rotation`, `angularDisplacement` (radians; exclusive with `endRotation`), `endRotation` (exclusive with `angularDisplacement`, `tangents` and `trajectory`), `tangents`, `trajectory` and `slide`. Casting one half-space against a half-space collider throws `RangeError: cannot cast one half-space against another`.
- The scan runs the same broadphase (`AABB` of the swept motion) and narrowphase kernels as `shapeCast`, accepts contacts through the same chain and slide rules, and keeps the scene fixed for the duration of the query; it reads the scene and mutates nothing, so no `step` is needed before querying a freshly built world.
- Companions: `shapeCast` returns the nearest hit and `shapeCastAll` the hits sorted by `fraction` then collider (collecting with `visitShapeHits` and returning `1` reproduces that array exactly); `visitRayHits` applies the same clipping contract to ray segments; `createQueryIndex(world).visitShapeHits(shape, origin, displacement, visitor, options)` runs the identical visit over captured poses until `index.refresh()` is called after the scene changes.

### TypeScript signatures

```ts
function visitShapeHits(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, visitor: (hit: ShapeCastHit) => number, options?: CastOptions): CastVisit
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createQueryIndex, createWorld, shapeCastAll, visitShapeHits } from '@danielsimonjr/physjs';
```

### Basic Examples

Three colliders on the path: the visitor sees one swept hit each, in collider-handle order, and the stats report every callback accepted.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
[2, 4, 8].forEach((x) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 }));
const probe = { type: 'circle', radius: 0.25 };
const hits = [];
const stats = visitShapeHits(world, probe, [0, 0], [12, 0], (hit) => {
  hits.push({ collider: hit.collider, distance: r(hit.distance), fraction: r(hit.fraction) });
  return 1;
});
console.log(JSON.stringify(hits));
console.log(JSON.stringify(stats));
```
**Out[1]=**
```text
[{"collider":1,"distance":1.25,"fraction":0.104167},{"collider":2,"distance":3.25,"fraction":0.270833},{"collider":3,"distance":7.25,"fraction":0.604167}]
{"visited":3,"accepted":3,"maxFraction":1,"stopped":false}
```

Anatomy of one hit: obstacle witness and shape witness coincide at 1.5 m, the surface normal faces the incoming shape, and `return 0` stops after the first callback.

**In[2]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const probe = { type: 'circle', radius: 0.25 };
visitShapeHits(world, probe, [0, 0], [12, 0], (hit) => {
  console.log(JSON.stringify({
    body: hit.body,
    collider: hit.collider,
    point: hit.point.map(r),
    shapePoint: hit.shapePoint.map(r),
    normal: hit.normal.map(r),
    distance: r(hit.distance),
    fraction: r(hit.fraction),
    initialOverlap: hit.initialOverlap,
  }));
  return 0;
});
```
**Out[2]=**
```text
{"body":0,"collider":1,"point":[1.5,0,0],"shapePoint":[1.5,0,0],"normal":[-1,0,0],"distance":1.25,"fraction":0.104167,"initialOverlap":false}
```

### Scope

Cursors are visited in collider-handle order even when a far collider is created first: `-1` ignores it, and returning the fraction of the near hit clips the remaining sweep so the middle collider is never swept.

**In[3]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const at = (x) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const far = at(8);
const near = at(2);
at(4);
const probe = { type: 'circle', radius: 0.25 };
const order = [];
const stats = visitShapeHits(world, probe, [0, 0], [12, 0], (hit) => {
  order.push(hit.collider);
  return hit.collider === far ? -1 : hit.fraction;
});
console.log(JSON.stringify(order));
console.log(JSON.stringify({ ...stats, maxFraction: r(stats.maxFraction) }));
```
**Out[3]=**
```text
[1,2]
{"visited":2,"accepted":1,"maxFraction":0.104167,"stopped":false}
```

A callback that returns 0 stops the query after one visited collider: nothing further is swept and `maxFraction` drops to 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
[2, 4, 8].forEach((x) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 }));
const probe = { type: 'circle', radius: 0.25 };
const stats = visitShapeHits(world, probe, [0, 0], [12, 0], () => 0);
console.log(JSON.stringify(stats));
```
**Out[4]=**
```text
{"visited":1,"accepted":1,"maxFraction":0,"stopped":true}
```

The same call in a 3-D world: triple inputs, a sphere probe, and triples stored for `point` and `normal`; a larger probe touches the same obstacle earlier but the witness stays on the obstacle surface.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
[2, 4].forEach((x) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0, 0] }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 }));
const probe = { type: 'sphere', radius: 0.75 };
const seen = [];
visitShapeHits(world, probe, [0, 0, 0], [12, 0, 0], (hit) => {
  seen.push({ collider: hit.collider, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r) });
  return 1;
});
console.log(JSON.stringify(seen));
```
**Out[5]=**
```text
[{"collider":1,"distance":0.75,"point":[1.5,0,0],"normal":[-1,0,0]},{"collider":2,"distance":2.75,"point":[3.5,0,0],"normal":[-1,0,0]}]
```

### Properties and Relations

Collecting every hit through the visitor reproduces `shapeCastAll` exactly, and `createQueryIndex(world).visitShapeHits` runs the same visit over captured poses.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
[2, 4].forEach((x) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 }));
const probe = { type: 'circle', radius: 0.25 };
const from = [];
visitShapeHits(world, probe, [0, 0], [12, 0], (hit) => {
  from.push(hit);
  return 1;
});
console.log(JSON.stringify(from) === JSON.stringify(shapeCastAll(world, probe, [0, 0], [12, 0])));
console.log(JSON.stringify(createQueryIndex(world).visitShapeHits(probe, [0, 0], [12, 0], () => 1)));
```
**Out[6]=**
```text
true
{"visited":2,"accepted":2,"maxFraction":1,"stopped":false}
```

The returned fraction clips the remaining sweep in original time, and `maxFraction` reports the smallest bound handed back: 0.5 hides the far collider, the exact fraction of the near hit clips it tighter still.

**In[7]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
[4, 8].forEach((x) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 }));
const probe = { type: 'circle', radius: 0.25 };
const short = visitShapeHits(world, probe, [0, 0], [12, 0], () => 0.5);
const exact = visitShapeHits(world, probe, [0, 0], [12, 0], (hit) => hit.fraction);
console.log(JSON.stringify({ ...short, maxFraction: r(short.maxFraction) }));
console.log(JSON.stringify({ ...exact, maxFraction: r(exact.maxFraction) }));
```
**Out[7]=**
```text
{"visited":1,"accepted":1,"maxFraction":0.5,"stopped":false}
{"visited":1,"accepted":1,"maxFraction":0.270833,"stopped":false}
```

### Possible Issues

The return contract is checked at every callback: non-numbers, out-of-range fractions and a non-function visitor throw, while `-1`, `0`, `1` and in-between fractions are accepted.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const probe = { type: 'circle', radius: 0.25 };
const attempt = (visitor) => {
  try {
    visitShapeHits(world, probe, [0, 0], [12, 0], visitor);
    console.log('ok');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => -1);
attempt(() => 0);
attempt(() => 1);
attempt(() => 0.5);
attempt(() => 2);
attempt(() => Number.NaN);
attempt(null);
```
**Out[8]=**
```text
ok
ok
ok
ok
RangeError: visitor must return -1 or a fraction in [0, 1]
RangeError: visitor must return -1 or a fraction in [0, 1]
TypeError: visitor must be a function
```

## See Also

Collecting with the visitor and returning `1` reproduces [`shapeCastAll`](shapeCastAll.md) exactly; [`visitRayHits`](visitRayHits.md) applies the same clipping contract to rays; [`shapeCast`](shapeCast.md) returns only the nearest hit.

[`shapeCast`](shapeCast.md) · [`shapeCastAll`](shapeCastAll.md) · [`visitRayHits`](visitRayHits.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L729`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L729)

<!-- END GENERATED -->
