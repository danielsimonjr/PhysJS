[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / boxSceneQueries

# boxSceneQueries

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:278`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-scene.ts#L278)

**Usage**

```ts
boxSceneQueries(world, bindings)
```

`boxSceneQueries(world, bindings)` returns a frozen live scene-query interface (`raycast`, `raycastAll`, `shapeCast`, `shapeCastAll`, `overlap`, `pointQuery`, `queryAabb`, `bodyAt`) over `world` that filters with 64-bit Box masks and attaches native shape, material, and feature identity from `bindings`.

## Import

```ts
import { boxSceneQueries } from '@danielsimonjr/physjs';
```

## Details

- `bindings` is a `BoxQueryBindings` object (`shapeFilters`, `surfaces`, optional `bodyFrames`). Construction validates all entries immediately: bad shape filters throw `RangeError` (`invalid Box shape filter binding`, `invalid Box sensor bounds` or `invalid Box compound contact bounds`), bad surfaces (missing handle, non-`bigint` or out-of-range `userMaterialId`, or a `materialIndex` that is not a nonnegative safe integer) throw `RangeError: invalid Box surface identity`, and invalid `bodyFrames` throw `RangeError: invalid Box body frame` (or a stale-body `RangeError`).
- The view reads `bindings` live on each query call, so mutating `shapeFilters` or `surfaces` changes subsequent hit identity and filtering immediately.
- Every hit carries `boxHitIdentity` fields when bound: `shapeId` (`bigint`), `userMaterialId` (`bigint`), `materialIndex` (3-D only, defaulting to `0`), `triangleIndex`, and `childIndex`. By default hits are collapsed to one hit per native `shapeId` via `firstBoxHits`; pass `perCollider: true` to report every matching collider.
- Queries filter with `boxQueryFilter` (no group overrides or custom filter callbacks), defaulting to `{ categoryBits: 1n, maskBits: 0xffffffffffffffffn }` in 2-D and full 64-bit masks in 3-D. Non-boolean `perCollider` or `skipInitial` throws `TypeError`; invalid `filter` bits throw `RangeError: invalid Box query filter`.
- `raycast` returns the closest hit and defaults `skipInitial` to `true`, while `raycastAll` returns all hits sorted by distance and defaults `skipInitial` to `false`. Finite `maxDistance` adds `fraction: distance / maxDistance`. `shapeCast` and `shapeCastAll` default `linearSlop` to `0.005` m (`BOX_LINEAR_SLOP`) unless `skin` or `linearSlop` is specified, and drop `fraction === 0` hits when `skipInitial: true`.
- `bodyAt(body, transform)` returns a frozen single-body query object (`castRay`, `castShape`, `overlapShape`, `collideMover`) that evaluates a 3-D body at an explicit native origin pose (`position` in m, optional `rotation` quaternion `[w, x, y, z]`) without modifying `world`; calling `bodyAt` in 2-D throws `RangeError: bodyAt requires a spatial world`.

### TypeScript signatures

```ts
function boxSceneQueries(world: World, bindings: BoxQueryBindings): Readonly<{ bodyAt(body: BodyHandle, transform: BoxBodyTransform): Readonly<{ castRay(origin: NumericInput, translation: NumericInput, options?: Pick<BoxBodyCastOptions, "maxFraction" | "filter">): BoxBodyHit | undefined; castShape(shape: BoxQueryShape, origin: NumericInput, translation: NumericInput, options?: BoxBodyCastOptions): BoxBodyHit | undefined; overlapShape(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyOptions): boolean; collideMover(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyMoverOptions): BoxBodyPlane[]; }>; raycast(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit | undefined; raycastAll(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit[]; shapeCast(shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions): BoxShapeHit | undefined; shapeCastAll: (shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions) => BoxShapeHit[]; overlap(shape: ShapeDescriptor, position: NumericInput, rotation?: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; pointQuery(point: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; queryAabb(min: NumericInput, max: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; }>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, boxSceneQueries, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Cast a ray from inside the first circle: `raycast` skips the initial hit at distance 0 and returns the far circle at distance 9.5 m with its bound `userMaterialId`, while `raycastAll` returns both hits.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
const a = add(0);
const b = add(10);
const view = boxSceneQueries(world, {
  shapeFilters: new Map(),
  surfaces: new Map([[a, { userMaterialId: 1000n }], [b, { userMaterialId: 2000n }]]),
});
const hit = view.raycast([0, 0], [1, 0], 20);
const all = view.raycastAll([0, 0], [1, 0], 20);
assert.equal(hit.userMaterialId, 2000n);
assert.ok(Math.abs(hit.distance - 9.5) < 1e-12);
assert.ok(Math.abs(hit.fraction - 0.475) < 1e-12);
assert.equal(all.length, 2);
console.log(hit.userMaterialId.toString(), hit.distance, hit.fraction, all.length);
```
**Out[1]=**
```text
2000 9.5 0.475 2
```

### Scope

Overlap, point, and AABB queries attach bound identity on a frozen query view.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
const a = add(0);
const b = add(10);
const view = boxSceneQueries(world, {
  shapeFilters: new Map(),
  surfaces: new Map([[a, { userMaterialId: 1000n }], [b, { userMaterialId: 2000n }]]),
});
const ov = view.overlap({ type: 'circle', radius: 0.5 }, [0, 0]);
const pt = view.pointQuery([10, 0]);
const aabb = view.queryAabb([-1, -1], [1, 1]);
assert.equal(Object.isFrozen(view), true);
assert.equal(ov.length, 1);
assert.equal(ov[0].userMaterialId, 1000n);
assert.equal(pt.length, 1);
assert.equal(pt[0].userMaterialId, 2000n);
assert.equal(aabb.length, 1);
console.log(ov.length, pt.length, aabb.length, Object.isFrozen(view));
```
**Out[2]=**
```text
1 1 1 true
```

### Properties and Relations

Live map edits immediately change subsequent hit identity, and `bodyAt` tests a 3-D body at an explicit pose without moving it in `world`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [0, 0, 0] });
const col = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const filters = new Map([[col, { shapeId: 4294967297n, categoryBits: 1n, maskBits: 1n, groupIndex: 0, enableCustomFiltering: false }]]);
const view = boxSceneQueries(world, { shapeFilters: filters, surfaces: new Map() });
const before = view.raycast([-5, 0, 0], [1, 0, 0]).shapeId;
filters.clear();
const after = view.raycast([-5, 0, 0], [1, 0, 0]).shapeId;
const atHit = view.bodyAt(body, { position: [1000, 0, 0] }).castRay([1000, 1, 0], [0, -1, 0]);
const worldMiss = view.raycast([1000, 1, 0], [0, -1, 0]);
assert.equal(before, 4294967297n);
assert.equal(after, undefined);
assert.ok(Math.abs(atHit.distance - 0.5) < 1e-12);
assert.equal(worldMiss, undefined);
console.log(before.toString(), String(after), atHit.distance, String(worldMiss));
```
**Out[3]=**
```text
4294967297 undefined 0.5 undefined
```

### Possible Issues

Invalid surface bindings throw at construction, and invalid per-call options throw `TypeError` or `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const errOf = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf(() => boxSceneQueries(world, { shapeFilters: new Map(), surfaces: new Map([[h, { userMaterialId: -1n }]]) }));
const view = boxSceneQueries(world, { shapeFilters: new Map(), surfaces: new Map([[h, { userMaterialId: 1000n }]]) });
const e2 = errOf(() => view.raycast([0, 0], [1, 0], 1, { perCollider: 1 }));
const e3 = errOf(() => view.raycast([0, 0], [1, 0], 1, { filter: { categoryBits: -1n, maskBits: 1n } }));
const e4 = errOf(() => view.bodyAt(body, { position: [0, 0] }));
assert.equal(e1, 'RangeError: invalid Box surface identity');
assert.equal(e2, 'TypeError: perCollider must be boolean');
assert.equal(e3, 'RangeError: invalid Box query filter');
assert.equal(e4, 'RangeError: bodyAt requires a spatial world');
console.log(e1, '|', e2, '|', e3, '|', e4);
```
**Out[4]=**
```text
RangeError: invalid Box surface identity | TypeError: perCollider must be boolean | RangeError: invalid Box query filter | RangeError: bodyAt requires a spatial world
```

## See Also

See [`createBoxQueryIndex`](createBoxQueryIndex.md) for the captured BVH counterpart, [`BoxBodyQueries`](BoxBodyQueries.md) for the `bodyAt` return type, [`boxQueryFilter`](boxQueryFilter.md), [`firstBoxHits`](firstBoxHits.md), [`decodeBoxSnapshot`](decodeBoxSnapshot.md), and [`replayBoxRecording`](replayBoxRecording.md).

[`createBoxQueryIndex`](createBoxQueryIndex.md) · [`BoxBodyQueries`](BoxBodyQueries.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`firstBoxHits`](firstBoxHits.md) · [`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxRecording`](replayBoxRecording.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L278`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-scene.ts#L278)

<!-- END GENERATED -->
