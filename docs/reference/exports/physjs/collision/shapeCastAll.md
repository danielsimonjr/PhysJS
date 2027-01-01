[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCastAll

# shapeCastAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1120`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L1120)

**Usage**

```ts
shapeCastAll(world, shape, origin, displacement, options?)
```

`shapeCastAll(world, shape, origin, displacement, options?)` moves a convex shape along `displacement` and returns the first hit with each collider, sorted by fraction and then by collider handle.

## Import

```ts
import { shapeCastAll } from '@danielsimonjr/physjs';
```

## Details

- A hit does not stop the motion. The shape passes through each collider, so later hits are also found.
- A hit has `collider`, `body`, `fraction` (0 to 1 of the motion), `distance` (m), the obstacle `point`, the `shapePoint` on the moving shape, the unit `normal` that points from the obstacle to the shape, and `initialOverlap`.
- `options` can have a start `rotation` (`[angle]` in 2-D or a quaternion `[w, x, y, z]` in 3-D), a `skin` (m) at which the cast stops before the surface, `skipInitial`, `stopAtPenetration`, `slide`, `tangents` or `trajectory` for a curved path, and the fields of a query filter.
- `angularDisplacement` turns the shape during the motion: `[angle]` in 2-D, or the rotation vector `axis * angle` in 3-D, in world axes and radians. The turn is about `pivot`, a world point, which is the shape origin by default. `endRotation` is an alternative.
- A shape that already overlaps or touches an obstacle gives a hit with a fraction of 0. With `stopAtPenetration: false` (the default is `true`), the cast ignores this hit when the shape is stationary, or moves away from or along the surface. A motion that goes deeper into the obstacle still gives the hit. The test uses the `normal` and the velocity of the contact point of the shape at the start, which includes a turn: a velocity against that `normal` goes deeper.
- `skipInitial: true` ignores all hits with a fraction of 0, also for a deeper motion. `slide: true` ignores the same hits as `stopAtPenetration: false`, and it also filters contacts at the shared faces of voxels and of `fixInternalEdges` colliders.
- On a rotating or curved path, `stopAtPenetration: false` and `slide: true` ignore the overlap until the shape is clear or starts to go deeper. Do not rely on a later return to the same obstacle: the cast can report it late or miss it. Use a separate cast for the return part.
- A `stopAtPenetration` or `skipInitial` that is not a boolean throws a `TypeError`.
- No hit gives an empty array.
- Sensors are found, unless the filter excludes them.
- A hit gives collider and body handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.

### TypeScript signatures

```ts
function shapeCastAll(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: CastOptions): ShapeCastHit[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, createWorld, getCollider, shapeCast, shapeCastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

A circle of radius 1 m moves 20 m and hits all 3 colliders, at 3, 8 and 13 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const hits = shapeCastAll(world, shape, [0, 0], [20, 0]);
const distances = hits.map((h) => h.distance);
assert.equal(hits.length, 3);
assert.ok([3, 8, 13].every((x, i) => Math.abs(distances[i] - x) < 1e-6));
console.log(distances.map((x) => x.toFixed(4)));
```
**Out[1]=**
```text
["3.0000","8.0000","13.0000"]
```

### Scope

Exclude one collider. 2 hits remain.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const hits = shapeCastAll(world, shape, [0, 0], [20, 0], { excludeCollider: mid });
const handles = hits.map((h) => h.collider);
assert.deepEqual(handles, [near, far]);
assert.deepEqual(handles, [1, 3]);
console.log(handles);
```
**Out[2]=**
```text
[1,3]
```

The shape starts in an overlap with the collider behind it. The default gives 2 hits, at 0 and 2 m. For a motion away from that collider, `stopAtPenetration: false` gives only the hit at 2 m. For a motion deeper into it, the hit at 0 m stays.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [behind, ahead] = [-0.5, 4].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const summary = (list) => list.map((h) => [h.collider, Number(h.distance.toFixed(4))]);
const all = summary(shapeCastAll(world, shape, [0, 0], [10, 0]));
const away = summary(shapeCastAll(world, shape, [0, 0], [10, 0], { stopAtPenetration: false }));
const deeper = summary(shapeCastAll(world, shape, [0, 0], [-10, 0], { stopAtPenetration: false }));
assert.deepEqual([behind, ahead], [1, 2]);
assert.deepEqual(all, [[1, 0], [2, 2]]);
assert.deepEqual(away, [[2, 2]]);
assert.deepEqual(deeper, [[1, 0]]);
console.log(JSON.stringify([all, away, deeper]));
```
**Out[3]=**
```text
[[[1,0],[2,2]],[[2,2]],[[1,0]]]
```

### Properties and Relations

The first element is the result of `shapeCast`: 3 m.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const [first] = shapeCastAll(world, shape, [0, 0], [20, 0]);
const single = shapeCast(world, shape, [0, 0], [20, 0]);
assert.equal(first.collider, single.collider);
assert.ok(Math.abs(first.distance - 3) < 1e-6 && Math.abs(single.distance - 3) < 1e-6);
console.log(first.collider === single.collider, first.distance.toFixed(4));
```
**Out[4]=**
```text
true 3.0000
```

### Possible Issues

A body with 2 colliders gives 2 hits, because the list has one hit for each collider and not for each body. On a rotating or curved path, stopAtPenetration false can report a later return to the same obstacle late or miss it. See [PhysJS #260](https://github.com/danielsimonjr/PhysJS/issues/260) and [PhysJS #266](https://github.com/danielsimonjr/PhysJS/issues/266).

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [5, 0] });
const shape = { type: 'circle', radius: 1 };
addColliders(world, body, [{ shape, density: 1 }, { shape, density: 1, offset: [3, 0] }]);
const hits = shapeCastAll(world, shape, [0, 0], [20, 0]);
const bodies = new Set(hits.map((h) => h.body)).size;
assert.deepEqual([hits.length, bodies], [2, 1]);
console.log(hits.length, bodies);
```
**Out[5]=**
```text
2 1
```

A hit handle carries no world identity. The handle 1 also names the unrelated first collider of another world.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const other = createWorld({ dims: 2 });
addCollider(other, addBody(other, { type: 'static' }), { shape: { type: 'circle', radius: 9 }, density: 1 });
const [{ collider }] = shapeCastAll(world, shape, [0, 0], [20, 0]);
const { radius } = getCollider(other, collider).shape;
assert.deepEqual([collider, radius], [1, 9]);
console.log(collider, radius);
```
**Out[6]=**
```text
1 9
```

## See Also

See [`shapeCast`](shapeCast.md) for the first hit, [`visitShapeHits`](visitShapeHits.md) for a visitor, and [`raycastAll`](raycastAll.md) for a ray.

[`shapeCast`](shapeCast.md) · [`visitShapeHits`](visitShapeHits.md) · [`raycastAll`](raycastAll.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L1120`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L1120)

<!-- END GENERATED -->
