[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCastAll

# shapeCastAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:709`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L709)

**Usage**

```ts
shapeCastAll(world, shape, origin, displacement, options?)
```

`shapeCastAll(world, shape, origin, displacement, options?)` sweeps `shape` from `origin` along `displacement` at constant rate (or along the prescribed rotation or curved path in `options`) and returns one `ShapeCastHit` per collider touched, sorted by time `fraction` then collider handle, or an empty array when nothing is swept.

## Import

```ts
import { shapeCastAll } from '@danielsimonjr/physjs';
```

## Details

- `origin` and `displacement` are read through `readWorldVector`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world (the plane `z = 0` of the same engine); plain arrays and typed arrays such as `Float64Array` both work. A wrong length throws `TypeError: origin must be an array of 3 numbers; got [0,0]` (labels `origin`, `displacement` or `pivot`, the rejected array echoed back). A zero `displacement` is legal when the cast carries a rotation or curved path instead.
- The scan validates the shape first: an unknown `type` throws `RangeError: shape type must be one of ...`, and a shape from the other dimensionality throws `RangeError: circle is a 2-D shape; this world is 3-D`. Casting a half-space while a half-space collider is in range throws `RangeError: cannot cast one half-space against another`.
- Each entry is a `ShapeCastHit`: `fraction` (dimensionless, 0 to 1, the position along the displacement interval), `distance` (metres travelled by the pivot up to impact, including any reversal; `fraction * |displacement|` for a constant-rate translation, the curve's arc measure under `tangents` or `trajectory`, and 0 for a pure rotation cast), `point` (world witness on the collider), `shapePoint` (world-space witness on the swept shape; the obstacle witness is `point`), `normal` (world unit vector from the collider toward the swept shape, opposing the travel) and `initialOverlap` (true when the separation was negative at `fraction` 0). In 2-D worlds `point`, `shapePoint` and `normal` keep three stored components with `z = 0`.
- The search visits colliders in collider-handle (creation) order. `castMotion` validates the options and builds the swept world bounds (`motionBounds`, margin covering skin, tolerance and the rotation sweep), each collider in range passes an axis-aligned bounds overlap, then the linear narrowphase `sweep` runs, or `rigidSweep` when the cast carries an angular displacement, `endRotation`, `tangents` or `trajectory`. Every collider contributes at most one hit: its first contact along the path. The returned array is sorted by `fraction` ascending, then by collider handle, so a tie reports the lower handle first. The call reads the scene only and mutates nothing; no `step` is needed before querying a freshly built world, and the scene must stay fixed while the query runs.
- `options` extends `QueryFilter` with cast controls: `skipInitial: true` drops time-zero hits, including touches and penetrations (but not hits at a positive fraction); `skin` stops the cast this many metres before touching (finite and non-negative, checked with `RangeError: skin must be finite and nonnegative`); `linearSlop` is the box-style core clearance, exclusive with `skin` (`RangeError: linearSlop cannot be combined with skin or targetDistance`) and required, with a translation, by `canEncroach`; `pivot` sets the world centre of rotation (defaults to `origin`); `rotation` sets the initial orientation; `angularDisplacement` turns the shape by a total angle in radians (a 3-vector in 3-D, a scalar about +z in 2-D); `endRotation` is an absolute final orientation blended by normalized linear interpolation, exclusive with `angularDisplacement` and with `tangents` or `trajectory` (`RangeError: supply endRotation or angularDisplacement, only one is allowed`).
- `filter` fields (`flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types`, `predicate(handle, record)`) select candidates exactly as in the other collision queries; disabled colliders and colliders on disabled bodies never report, and sensors are included unless `excludeSensors` is set. `skipInitial` must be boolean (`TypeError: skipInitial must be boolean`), as must `canEncroach`, and a non-finite negative `skin` is rejected before the scene is read.
- Companions: `shapeCast` returns the earliest hit alone (equal to `shapeCastAll(...)[0]`, ties resolved to the lower handle); `visitShapeHits` walks the same hits with a visitor that returns -1 to ignore, 0 to stop, or a fraction clipping the remaining search, and reports `CastVisit` counts; `castShapePair` sweeps two shapes without a scene; `createQueryIndex(world).shapeCastAll` is the captured wrapper for repeated queries (call `index.refresh()` after the scene changes).

### TypeScript signatures

```ts
function shapeCastAll(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: CastOptions): ShapeCastHit[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createQueryIndex, createWorld, shapeCast, shapeCastAll, visitShapeHits } from '@danielsimonjr/physjs';
```

### Basic Examples

A static sphere 4 m along `x`: the same-radius probe first touches it three quarters along the 4 m move, and both witness points sit at the shared contact plane in world space.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const block = addBody(world, { type: 'static', position: [4, 0, 0] });
addCollider(world, block, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const hit = shapeCastAll(world, { type: 'sphere', radius: 0.5 }, [0, 0, 0], [4, 0, 0])[0];
console.log(JSON.stringify({ ...hit, fraction: r(hit.fraction), distance: r(hit.distance), point: hit.point.map(r), shapePoint: hit.shapePoint.map(r), normal: hit.normal.map(r) }));
```
**Out[1]=**
```text
{"body":0,"collider":1,"point":[3.5,0,0],"shapePoint":[3.5,0,0],"normal":[-1,0,0],"initialOverlap":false,"fraction":0.75,"distance":3}
```

Several colliders in range each report their first hit, sorted by `fraction` then collider handle — here the later-created near body sorts before the far one.

**In[2]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const far = addBody(world, { type: 'static', position: [3, 0, 0] });
addCollider(world, far, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const near = addBody(world, { type: 'static', position: [2, 0, 0] });
addCollider(world, near, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const hits = shapeCastAll(world, { type: 'sphere', radius: 0.25 }, [0, 0, 0], [12, 0, 0]);
console.log(JSON.stringify(hits.map((h) => ({ collider: h.collider, fraction: r(h.fraction), distance: r(h.distance), point: h.point.map(r) }))));
```
**Out[2]=**
```text
[{"collider":2,"fraction":0.104167,"distance":1.25,"point":[1.5,0,0]},{"collider":1,"fraction":0.1875,"distance":2.25,"point":[2.5,0,0]}]
```

A cast that points away from every collider returns an empty array.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const block = addBody(world, { type: 'static', position: [3, 0, 0] });
addCollider(world, block, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const hits = shapeCastAll(world, { type: 'sphere', radius: 0.5 }, [0, 0, 0], [-6, 0, 2]);
console.log(JSON.stringify(hits));
```
**Out[3]=**
```text
[]
```

### Scope

In a 2-D world the inputs are `[x, y]`, while the reported `point`, `shapePoint` and `normal` keep three stored components with `z = 0`.

**In[4]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static', position: [0, 5] });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [3, 1] }, density: 1 });
const hit = shapeCastAll(world, { type: 'circle', radius: 0.5 }, [0, 2], [0, 6])[0];
console.log(JSON.stringify({ ...hit, fraction: r(hit.fraction), distance: r(hit.distance), point: hit.point.map(r), shapePoint: hit.shapePoint.map(r), normal: hit.normal.map(r) }));
```
**Out[4]=**
```text
{"body":0,"collider":1,"point":[0,4,0],"shapePoint":[0,4,0],"normal":[0,-1,0],"initialOverlap":false,"fraction":0.25,"distance":1.5}
```

A cast that starts inside a collider reports it at `fraction` 0 with `initialOverlap: true`; `skipInitial: true` drops that time-zero hit.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const block = addBody(world, { type: 'static', position: [0.8, 0, 0] });
addCollider(world, block, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const start = shapeCastAll(world, { type: 'sphere', radius: 0.5 }, [0, 0, 0], [3, 0, 0])[0];
console.log(JSON.stringify({ body: start.body, collider: start.collider, fraction: r(start.fraction), initialOverlap: start.initialOverlap }));
const skipped = shapeCastAll(world, { type: 'sphere', radius: 0.5 }, [0, 0, 0], [3, 0, 0], { skipInitial: true });
console.log(JSON.stringify(skipped));
```
**Out[5]=**
```text
{"body":0,"collider":1,"fraction":0,"initialOverlap":true}
[]
```

The `QueryFilter` fields narrow the candidates: `excludeCollider` removes the near body's collider from the search.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const first = addBody(world, { type: 'static', position: [2, 0, 0] });
const near = addCollider(world, first, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const second = addBody(world, { type: 'static', position: [4, 0, 0] });
addCollider(world, second, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const probe = { type: 'sphere', radius: 0.5 };
console.log(JSON.stringify(shapeCastAll(world, probe, [0, 0, 0], [8, 0, 0]).map((h) => h.collider)));
console.log(JSON.stringify(shapeCastAll(world, probe, [0, 0, 0], [8, 0, 0], { excludeCollider: near }).map((h) => h.collider)));
```
**Out[6]=**
```text
[1,2]
[2]
```

### Properties and Relations

`shapeCast` returns the earliest hit alone and `visitShapeHits` walks the same hits with clipping statistics.

**In[7]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const block = addBody(world, { type: 'static', position: [4, 0, 0] });
addCollider(world, block, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const probe = { type: 'sphere', radius: 0.5 };
const all = shapeCastAll(world, probe, [0, 0, 0], [4, 0, 0]);
const stats = visitShapeHits(world, probe, [0, 0, 0], [4, 0, 0], (hit) => hit.fraction);
console.log(String(all.length) + ' hits; shapeCast reports collider ' + String(shapeCast(world, probe, [0, 0, 0], [4, 0, 0]).collider));
console.log(JSON.stringify({ visited: stats.visited, accepted: stats.accepted, maxFraction: r(stats.maxFraction) }));
```
**Out[7]=**
```text
1 hits; shapeCast reports collider 1
{"visited":1,"accepted":1,"maxFraction":0.75}
```

Hits are sorted by `fraction`, then by collider handle on ties; for a constant-rate translation `distance` is `fraction` times the displacement length.

**In[8]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
for (const x of [8, 3, 3, 6]) {
  const body = addBody(world, { type: 'static', position: [x, 0, 0] });
  addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
}
const hits = shapeCastAll(world, { type: 'sphere', radius: 0.25 }, [0, 0, 0], [12, 0, 0]);
console.log(JSON.stringify(hits.map((h) => ({ collider: h.collider, fraction: r(h.fraction), distance: r(h.distance) }))));
```
**Out[8]=**
```text
[{"collider":2,"fraction":0.1875,"distance":2.25},{"collider":3,"fraction":0.1875,"distance":2.25},{"collider":4,"fraction":0.4375,"distance":5.25},{"collider":1,"fraction":0.604167,"distance":7.25}]
```

`skin` stops the cast a set distance before touching: the same cast from Basic Examples stops with a 0.75 m gap still open.

**In[9]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const block = addBody(world, { type: 'static', position: [4, 0, 0] });
addCollider(world, block, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const hit = shapeCastAll(world, { type: 'sphere', radius: 0.5 }, [0, 0, 0], [4, 0, 0], { skin: 0.75 })[0];
console.log(JSON.stringify({ fraction: r(hit.fraction), distance: r(hit.distance), initialOverlap: hit.initialOverlap }));
```
**Out[9]=**
```text
{"fraction":0.5625,"distance":2.25,"initialOverlap":false}
```

### Possible Issues

`skin` and `linearSlop` are mutually exclusive, and a negative `skin` is rejected before the scene is read.

**In[10]:=**
```ts
const world = createWorld({ dims: 3 });
try {
  shapeCastAll(world, { type: 'sphere', radius: 0.5 }, [0, 0, 0], [1, 0, 0], { skin: -1 });
} catch (e) {
  console.log(e instanceof RangeError, e.message);
}
try {
  shapeCastAll(world, { type: 'sphere', radius: 0.5 }, [0, 0, 0], [1, 0, 0], { skin: 0, linearSlop: 0.005 });
} catch (e) {
  console.log(e instanceof RangeError, e.message);
}
```
**Out[10]=**
```text
true skin must be finite and nonnegative
true linearSlop cannot be combined with skin or targetDistance
```

## See Also

Companions are [`shapeCast`](shapeCast.md) for the earliest hit alone, [`visitShapeHits`](visitShapeHits.md) for a visitor walk with clipping statistics and [`castShapePair`](castShapePair.md) for a scene-free two-shape sweep.

[`shapeCast`](shapeCast.md) · [`visitShapeHits`](visitShapeHits.md) · [`castShapePair`](castShapePair.md) · [`raycast`](raycast.md) · [`raycastAll`](raycastAll.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L709`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L709)

<!-- END GENERATED -->
