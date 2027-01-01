[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / createBoxQueryIndex

# createBoxQueryIndex

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:285`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-scene.ts#L285)

**Usage**

```ts
createBoxQueryIndex(world, bindings)
```

`createBoxQueryIndex(world, bindings)` captures a snapshot of `world` and its native Box bindings into a frozen BVH-accelerated query index exposing all `boxSceneQueries` methods plus `revision`, `steps`, `time`, `size`, and `refresh(next?)`.

## Import

```ts
import { createBoxQueryIndex } from '@danielsimonjr/physjs';
```

## Details

- At construction, `createBoxQueryIndex` deep-clones `{ shapeFilters, surfaces, bodyFrames }` via `structuredClone`, validates every binding against `world`, and captures the world's bodies and colliders through `queryCapture(world)` into a balanced BVH (keeping unbounded half-spaces in a separate flat list).
- `revision` starts at `1` and increments by `1` on each successful `refresh`. `steps` and `time` (in s) reflect the captured world clock, and `size` is the count of captured enabled colliders.
- Because both geometry and bindings are captured, subsequent body removals, simulation steps, or mutations to the caller's binding maps do not affect queries until `refresh(next?)` is called.
- `refresh(next?)` clones and validates `next` (defaulting to the last accepted source bindings) before refreshing the underlying `QueryIndex`. If validation fails, it throws `RangeError` and leaves `revision`, `size`, and the previous capture intact.
- Query semantics (`raycast`, `raycastAll`, `shapeCast`, `shapeCastAll`, `overlap`, `pointQuery`, `queryAabb`, and 3-D-only `bodyAt`) match `boxSceneQueries`: 64-bit mask filtering via `boxQueryFilter`, `firstBoxHits` grouping unless `perCollider: true`, `0.005` m default sweep `linearSlop`, and `fraction = distance / maxDistance` for finite ray limits.

### TypeScript signatures

```ts
function createBoxQueryIndex(world: World, bindings: BoxQueryBindings): Readonly<{ revision: number; steps: number; time: number; size: number; refresh(next?: BoxQueryBindings): void; bodyAt(body: BodyHandle, transform: BoxBodyTransform): Readonly<{ castRay(origin: NumericInput, translation: NumericInput, options?: Pick<BoxBodyCastOptions, "maxFraction" | "filter">): BoxBodyHit | undefined; castShape(shape: BoxQueryShape, origin: NumericInput, translation: NumericInput, options?: BoxBodyCastOptions): BoxBodyHit | undefined; overlapShape(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyOptions): boolean; collideMover(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyMoverOptions): BoxBodyPlane[]; }>; raycast(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit | undefined; raycastAll(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit[]; shapeCast(shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions): BoxShapeHit | undefined; shapeCastAll: (shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions) => BoxShapeHit[]; overlap(shape: ShapeDescriptor, position: NumericInput, rotation?: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; pointQuery(point: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; queryAabb(min: NumericInput, max: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; }>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createBoxQueryIndex, createWorld, removeBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a captured query index over two circles and read its counters (`revision`, `steps`, `time`, `size`) and a closest ray hit with bound material identity.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
add(0);
const far = add(10);
const index = createBoxQueryIndex(world, {
  shapeFilters: new Map(),
  surfaces: new Map([[far, { userMaterialId: 1000n }]]),
});
const hit = index.raycast([0, 0], [1, 0], 20);
assert.equal(index.revision, 1);
assert.equal(index.steps, 0);
assert.equal(index.time, 0);
assert.equal(index.size, 2);
assert.equal(hit.collider, far);
assert.ok(Math.abs(hit.distance - 9.5) < 1e-12);
assert.ok(Math.abs(hit.fraction - 0.475) < 1e-12);
assert.equal(hit.userMaterialId, 1000n);
console.log(index.revision, index.size, hit.distance, hit.userMaterialId.toString());
```
**Out[1]=**
```text
1 2 9.5 1000
```

### Scope

Overlap, point, and AABB queries run against the captured tree on a frozen index object.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
add(0);
add(10);
const index = createBoxQueryIndex(world, { shapeFilters: new Map(), surfaces: new Map() });
const ov = index.overlap({ type: 'circle', radius: 0.5 }, [10, 0]);
const pt = index.pointQuery([0, 0]);
const aabb = index.queryAabb([-0.6, -0.6], [0.6, 0.6]);
assert.equal(Object.isFrozen(index), true);
assert.equal(ov.length, 1);
assert.equal(pt.length, 1);
assert.equal(aabb.length, 1);
console.log(Object.isFrozen(index), ov.length, pt.length, aabb.length);
```
**Out[2]=**
```text
true 1 1 1
```

### Properties and Relations

Stepping the world, removing bodies, or editing the source maps does not change captured queries until `refresh()` runs.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
add(0);
const far = add(10);
const surfaces = new Map([[far, { userMaterialId: 1000n }]]);
const index = createBoxQueryIndex(world, { shapeFilters: new Map(), surfaces });
const hitBefore = index.raycast([5, 0], [1, 0]);
step(world, 0.01);
step(world, 0.01);
surfaces.set(far, { userMaterialId: 2000n });
assert.equal(index.steps, 0);
assert.equal(index.time, 0);
assert.equal(index.raycast([5, 0], [1, 0]).userMaterialId, 1000n);
index.refresh();
assert.equal(index.revision, 2);
assert.equal(index.steps, 2);
assert.ok(Math.abs(index.time - 0.02) < 1e-12);
assert.equal(index.raycast([5, 0], [1, 0]).userMaterialId, 2000n);
removeBody(world, hitBefore.body);
assert.equal(index.size, 2);
index.refresh({ shapeFilters: new Map(), surfaces: new Map() });
assert.equal(index.revision, 3);
assert.equal(index.size, 1);
assert.equal(index.raycast([5, 0], [1, 0]), undefined);
console.log(index.revision, index.steps, index.time, index.size);
```
**Out[3]=**
```text
3 2 0.02 1
```

### Possible Issues

A failed `refresh` with invalid bindings throws `RangeError` atomically, preserving the previous capture and `revision`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
add(0);
const far = add(10);
const index = createBoxQueryIndex(world, {
  shapeFilters: new Map(),
  surfaces: new Map([[far, { userMaterialId: 1000n }]]),
});
let err = '';
try {
  index.refresh({ shapeFilters: new Map(), surfaces: new Map([[far, { userMaterialId: -1n }]]) });
} catch (e) {
  err = e.name + ': ' + e.message;
}
const after = index.raycast([0, 0], [1, 0]);
assert.equal(err, 'RangeError: invalid Box surface identity');
assert.equal(index.revision, 1);
assert.equal(after.userMaterialId, 1000n);
console.log(err, '|', index.revision, after.userMaterialId.toString());
```
**Out[4]=**
```text
RangeError: invalid Box surface identity | 1 1000
```

## See Also

See [`boxSceneQueries`](boxSceneQueries.md) for the live-view counterpart, [`createQueryIndex`](../collision/createQueryIndex.md) for plain PhysJS worlds, [`firstBoxHits`](firstBoxHits.md), [`boxQueryFilter`](boxQueryFilter.md), [`decodeBoxSnapshot`](decodeBoxSnapshot.md), and [`replayBoxRecording`](replayBoxRecording.md).

[`boxSceneQueries`](boxSceneQueries.md) · [`createQueryIndex`](../collision/createQueryIndex.md) · [`firstBoxHits`](firstBoxHits.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxRecording`](replayBoxRecording.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L285`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-scene.ts#L285)

<!-- END GENERATED -->
