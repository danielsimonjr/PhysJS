[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCast

# shapeCast

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:698`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L698)

**Usage**

```ts
shapeCast(world, shape, origin, displacement, options?)
```

`shapeCast(world, shape, origin, displacement, options?)` sweeps `shape` from `origin` through the constant-rate world translation `displacement` (metres) and returns the earliest `ShapeCastHit` — `{ body, collider, point, shapePoint, normal, initialOverlap, fraction, distance }` — or `undefined` when the whole path stays clear; the scan is a conservative advancement that uses the current separating plane as a lower bound on travel.

## Import

```ts
import { shapeCast } from '@danielsimonjr/physjs';
```

## Details

- `origin` and `displacement` are read through `readWorldVector`: `[x, y]` in a 2-D world, `[x, y, z]` in a 3-D world; plain arrays and typed arrays such as `Float64Array` both work. A wrong length throws `TypeError: origin must be an array of 3 numbers; got [0,0]` (label `origin` or `displacement`, the rejected array echoed back). The `shape` is a `ShapeDescriptor`, validated first: an unknown type throws `RangeError: shape type must be one of ...`, and a shape of the wrong dimensionality throws `RangeError: circle is a 2-D shape; this world is 3-D`.
- The hit `fraction` is in [0, 1] over the full displacement and `distance` is the length travelled by the shape pivot up to impact in metres, including any reversal: for a pure translation `distance = fraction * |displacement|`, and for curved sweeps (`trajectory`, `tangents`, `angularDisplacement` or `endRotation`) it is the pivot arc length from the motion curve. `point` is the obstacle witness, `shapePoint` is the witness on the swept shape, `normal` is the unit obstacle-surface normal facing the swept shape, and all three are stored triples with `z = 0` in 2-D worlds. Body handles are 0-based (the first `addBody` reports `body: 0`) while collider handles start at 1.
- `initialOverlap` is true when the sweep reports `fraction: 0`, so both a cast that starts inside a collider and a cast that starts exactly on the surface report the hit at `fraction: 0`, `distance: 0` with `initialOverlap: true`; `skipInitial: true` drops these time-zero hits, whether the shape starts touching or penetrating.
- The scan visits colliders in collider-handle (creation) order and reports the earliest hit: the smallest `fraction`, with exact ties resolved to the lowest collider handle. Each candidate first passes a swept-bounds (`aabbOverlap`) broad-phase test that includes the whole motion, and the same shape kernels and acceptance rules as `findContacts` decide the hit, so a one-sided `halfSpace2d` retains its front face only (a cast from behind the plane reports nothing, matching `chain2d` floor behaviour).
- `options` (a `CastOptions` object, a `QueryFilter` extension) control the sweep: `skipInitial: true` drops time-zero hits, `skin` (metres, default 0) stops that many metres before touching, `slide` ignores initial contacts when travelling away from or tangent to the surface, `linearSlop` (metres, box-style core clearance, typically 0.005) with `canEncroach` permits the extra slop of travel, `pivot` (world centre of rotation at the start, default the shape origin) with `angularDisplacement` (radians total world rotation: `[angle]` in 2-D, axis times angle in 3-D) or `endRotation` (absolute final orientation for normalized linear interpolation) sweeps a rotating shape, `rotation` sets the swept shape's initial orientation (`[angle]` in 2-D, `[w, x, y, z]` quaternion in 3-D), and `trajectory` / `tangents` prescribe Hermite offsets from or derivatives over the constant-rate path.
- The `QueryFilter` fields `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, collider)` select candidates: disabled colliders and colliders on disabled bodies never report, sensors are included unless `excludeSensors`, and any candidate whose shape and the cast shape are both half-spaces throws `RangeError: cannot cast one half-space against another` before the path is tested.
- Wrong option types and values throw before the scene is read: `TypeError: skipInitial must be boolean`, `TypeError: canEncroach must be boolean`, `RangeError: skin must be finite and nonnegative`, `RangeError: linearSlop must be finite and positive`, `RangeError: linearSlop cannot be combined with skin or targetDistance` (`linearSlop` with `skin`), `RangeError: supply endRotation or angularDisplacement, only one is allowed`, `RangeError: trajectory or tangents cannot be combined with endRotation`, and `RangeError: canEncroach requires a translation with linearSlop` (`canEncroach` with no `linearSlop`, a rotation or a curved motion).
- Companions: `shapeCastAll` returns every first hit per collider sorted by `fraction`, then collider handle (`shapeCast` is the first entry of that list), `visitShapeHits` walks the hits with a visitor that can ignore, stop or shorten the search and returns a `CastVisit` tally, `castShapePair` sweeps one shape directly against another without a scene, and `createQueryIndex(world).shapeCast` is the captured wrapper for repeated queries (call `index.refresh()` after the scene changes). The call reads the scene only and mutates nothing, so a freshly built world needs no `step` before querying.

### TypeScript signatures

```ts
function shapeCast(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: CastOptions): ShapeCastHit | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createQueryIndex, createWorld, shapeCast, shapeCastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

A static circle ahead of a swept ball: the sweep stops when the two surfaces touch, at three quarters of the travel.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const target = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, target, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hit = shapeCast(world, ball, [0, 0], [4, 0]);
console.log(JSON.stringify({ collider: hit.collider, body: hit.body, fraction: r(hit.fraction), distance: r(hit.distance), point: hit.point.map(r), shapePoint: hit.shapePoint.map(r), normal: hit.normal.map(r) }));
```
**Out[1]=**
```text
{"collider":1,"body":0,"fraction":0.75,"distance":3,"point":[3.5,0,0],"shapePoint":[3.5,0,0],"normal":[-1,0,0]}
```

A path that never reaches the obstacle reports `undefined`: the same swept ball aimed across the path stays clear.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const target = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, target, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(String(shapeCast(world, ball, [0, 0], [0, 4])));
```
**Out[2]=**
```text
undefined
```

`skin` stops the sweep that many metres before touching: with `skin: 0.2` the same cast ends 0.2 m short, at a fraction of 0.7.

**In[3]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const target = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, target, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hit = shapeCast(world, ball, [0, 0], [4, 0], { skin: 0.2 });
console.log(JSON.stringify({ collider: hit.collider, body: hit.body, fraction: r(hit.fraction), distance: r(hit.distance) }));
```
**Out[3]=**
```text
{"collider":1,"body":0,"fraction":0.7,"distance":2.8}
```

### Scope

Sensors are swept like solid colliders unless `excludeSensors` is set: the same cast reports the sensor hit, then nothing once sensors are excluded.

**In[4]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const gate = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, gate, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const hit = shapeCast(world, ball, [0, 0], [4, 0]);
console.log(JSON.stringify({ collider: hit.collider, fraction: r(hit.fraction), distance: r(hit.distance) }));
console.log(String(shapeCast(world, ball, [0, 0], [4, 0], { excludeSensors: true })));
```
**Out[4]=**
```text
{"collider":1,"fraction":0.75,"distance":3}
undefined
```

A time-zero hit reports `fraction: 0` and `distance: 0` with `initialOverlap: true`, both for a cast that starts exactly touching and for one that starts penetrating; `skipInitial: true` drops it.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const target = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, target, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const touch = shapeCast(world, ball, [3.5, 0], [1, 0]);
console.log(JSON.stringify({ fraction: r(touch.fraction), distance: r(touch.distance), initialOverlap: touch.initialOverlap }));
const inside = shapeCast(world, ball, [3.7, 0], [0, 0]);
console.log(JSON.stringify({ fraction: r(inside.fraction), distance: r(inside.distance), initialOverlap: inside.initialOverlap }));
console.log(String(shapeCast(world, ball, [3.5, 0], [1, 0], { skipInitial: true })));
```
**Out[5]=**
```text
{"fraction":0,"distance":0,"initialOverlap":true}
{"fraction":0,"distance":0,"initialOverlap":true}
undefined
```

### Properties and Relations

`shapeCast` is the earliest entry of `shapeCastAll`, which returns the first hit per collider sorted by `fraction`, then collider handle.

**In[6]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const near = addBody(world, { type: 'static', position: [2, 0] });
addCollider(world, near, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const far = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, far, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(JSON.stringify(shapeCastAll(world, ball, [0, 0], [4, 0]).map((h) => ({ collider: h.collider, fraction: r(h.fraction) }))));
const sole = shapeCast(world, ball, [0, 0], [4, 0]);
console.log(JSON.stringify({ collider: sole.collider, fraction: r(sole.fraction) }));
```
**Out[6]=**
```text
[{"collider":1,"fraction":0.25},{"collider":2,"fraction":0.75}]
{"collider":1,"fraction":0.25}
```

For a translation `distance = fraction * |displacement|`: the swept r0.25 ball stops 1.25 m along the 2 m displacement, so both the fraction 0.625 and the 1.25 m distance report the same impact.

**In[7]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const probe = { type: 'circle', radius: 0.25 };
const target = addBody(world, { type: 'static', position: [0, 0] });
addCollider(world, target, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hit = shapeCast(world, probe, [2, 0], [-2, 0]);
console.log(JSON.stringify({ fraction: r(hit.fraction), distance: r(hit.distance), displacementLength: 2 }));
```
**Out[7]=**
```text
{"fraction":0.625,"distance":1.25,"displacementLength":2}
```

`createQueryIndex(world).shapeCast` is the captured wrapper and reports exactly the same hit as the direct scene call; it takes the shape, origin and displacement without the world.

**In[8]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const target = addBody(world, { type: 'static', position: [4, 0] });
addCollider(world, target, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
const viaIndex = index.shapeCast(ball, [0, 0], [4, 0]);
const direct = shapeCast(world, ball, [0, 0], [4, 0]);
console.log(JSON.stringify({ collider: viaIndex.collider, fraction: r(viaIndex.fraction), matchesDirect: viaIndex.collider === direct.collider && viaIndex.fraction === direct.fraction }));
```
**Out[8]=**
```text
{"collider":1,"fraction":0.75,"matchesDirect":true}
```

### Possible Issues

Option types are checked before the scene is read; a half-space cannot be cast against another half-space; a 2-D shape cannot enter a 3-D world; and the origin length must match the world's dimensions.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'halfSpace2d', normal: [-1, 0] }, density: 1 });
const circle = { type: 'circle', radius: 0.5 };
const half = { type: 'halfSpace2d', normal: [-1, 0] };
const attempt = (world, shape, origin, displacement, options) => {
  try {
    shapeCast(world, shape, origin, displacement, options);
    console.log('ok');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(world, circle, [0, 0], [4, 0], { skipInitial: 'yes' });
attempt(world, circle, [0, 0], [4, 0], { skin: -1 });
attempt(world, circle, [0, 0], [4, 0], { linearSlop: -1 });
attempt(world, circle, [0, 0], [4, 0], { linearSlop: 0.005, skin: 0.1 });
attempt(world, circle, [0, 0], [4, 0], { angularDisplacement: [Math.PI], endRotation: [0] });
attempt(world, circle, [0, 0], [4, 0], { canEncroach: true });
attempt(world, circle, [0, 0], [4, 0], { canEncroach: 'no' });
attempt(world, half, [0, 0], [4, 0]);
const space = createWorld({ dims: 3 });
attempt(space, circle, [0, 0, 0], [4, 0, 0]);
attempt(space, { type: 'sphere', radius: 0.5 }, [0, 0], [0, 0, 0]);
```
**Out[9]=**
```text
TypeError: skipInitial must be boolean
RangeError: skin must be finite and nonnegative
RangeError: linearSlop must be finite and positive
RangeError: linearSlop cannot be combined with skin or targetDistance
RangeError: supply endRotation or angularDisplacement, only one is allowed
RangeError: canEncroach requires a translation with linearSlop
TypeError: canEncroach must be boolean
RangeError: cannot cast one half-space against another
RangeError: circle is a 2-D shape; this world is 3-D
TypeError: origin must be an array of 3 numbers; got [0,0]
```

## See Also

`shapeCastAll` reports every first hit per collider, `visitShapeHits` walks the hits with a visitor, `castShapePair` sweeps one shape directly against another, and `raycast` tests a line instead of a swept volume.

[`shapeCastAll`](shapeCastAll.md) · [`visitShapeHits`](visitShapeHits.md) · [`castShapePair`](castShapePair.md) · [`raycast`](raycast.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L698`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L698)

<!-- END GENERATED -->
