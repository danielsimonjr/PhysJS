[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCast

# shapeCast

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:698`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L698)

**Usage**

```ts
shapeCast(world, shape, origin, displacement, options?)
```

`shapeCast(world, shape, origin, displacement, options?)` moves a convex shape from `origin` along `displacement` and returns the first collider that it hits, or `undefined`.

## Import

```ts
import { shapeCast } from '@danielsimonjr/physjs';
```

## Details

- A hit has `collider`, `body`, `fraction` (0 to 1 of the motion), `distance` (m), the obstacle `point`, the `shapePoint` on the moving shape, the unit `normal` that points from the obstacle to the shape, and `initialOverlap`.
- `angularDisplacement` turns the shape during the motion: `[angle]` in 2-D, or the rotation vector `axis * angle` in 3-D, in world axes and radians. The turn is about `pivot`, a world point, which is the shape origin by default. `endRotation` is an alternative.
- `options` can have a start `rotation`, a `skin` (m) at which the cast stops before the surface, `skipInitial`, `slide`, and the fields of a query filter.
- A shape that already overlaps or touches an obstacle gives a hit with a fraction of 0. `skipInitial: true` ignores these hits. `slide: true` ignores them only when the motion goes away from or along the surface.
- `origin` and `displacement` are in metres, with 3 components in 3-D and 2 components in 2-D. Points and normals in the result always have 3 components.
- The shape is not part of the world. The function does not change the world.
- Sensors are found, unless the filter excludes them.
- A shape of the wrong dimension, a negative `skin`, or both `endRotation` and `angularDisplacement` throws a `RangeError`.
- A hit gives collider and body handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.

### TypeScript signatures

```ts
function shapeCast(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: CastOptions): ShapeCastHit | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, shapeCast } from '@danielsimonjr/physjs';
```

### Basic Examples

A circle of radius 1 m moves 20 m to the right. It hits the collider at 5 m after 3 m, which is a fraction of 0.15.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const hit = shapeCast(world, shape, [0, 0], [20, 0]);
assert.equal(hit.collider, near);
assert.equal(near, 1);
assert.ok(Math.abs(hit.distance - 3) < 1e-6 && Math.abs(hit.fraction - 0.15) < 1e-6);
console.log(hit.collider, hit.distance.toFixed(4), hit.fraction.toFixed(4));
```
**Out[1]=**
```text
1 3.0000 0.1500
```

### Scope

A skin of 0.5 m stops the shape earlier: 2.5 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const hit = shapeCast(world, shape, [0, 0], [20, 0], { skin: 0.5 });
assert.ok(Math.abs(hit.distance - 2.5) < 1e-6);
console.log(hit.distance.toFixed(4));
```
**Out[2]=**
```text
2.5000
```

A bar that only turns also hits an obstacle. A turn of pi/2 counterclockwise reaches the circle after a part of the turn, so the travel of the origin is 0 m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addCollider(world, addBody(world, { type: 'static', position: [0, 3] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const bar = { type: 'rectangle', halfExtents: [3, 0.1] };
const still = shapeCast(world, bar, [0, 0], [0, 0]);
const hit = shapeCast(world, bar, [0, 0], [0, 0], { angularDisplacement: [Math.PI / 2] });
const early = hit.fraction > 0 && hit.fraction < 1;
assert.equal(still, undefined);
assert.equal(early, true);
assert.equal(hit.distance, 0);
console.log(still === undefined, early, hit.distance);
```
**Out[3]=**
```text
true true 0
```

### Properties and Relations

The normal points from the obstacle to the shape. Here it is `[-1, 0, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const { normal } = shapeCast(world, shape, [0, 0], [20, 0]);
assert.ok([-1, 0, 0].every((x, i) => Math.abs(normal[i] - x) < 1e-9));
console.log(normal.map((x) => Math.round(x) + 0));
```
**Out[4]=**
```text
[-1,0,0]
```

### Possible Issues

A start in an overlap gives a fraction of 0. With `skipInitial` the cast finds the next collider, 2 m away.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
for (const x of [0.5, 4]) addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 });
const first = shapeCast(world, shape, [0, 0], [10, 0]);
const next = shapeCast(world, shape, [0, 0], [10, 0], { skipInitial: true });
assert.deepEqual([first.fraction, first.initialOverlap], [0, true]);
assert.ok(Math.abs(next.distance - 2) < 1e-6);
console.log(first.fraction, first.initialOverlap, next.distance.toFixed(4));
```
**Out[5]=**
```text
0 true 2.0000
```

A hit handle carries no world identity. The handle 1 also names the unrelated first collider of another world.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const other = createWorld({ dims: 2 });
addCollider(other, addBody(other, { type: 'static' }), { shape: { type: 'circle', radius: 9 }, density: 1 });
const { collider } = shapeCast(world, shape, [0, 0], [20, 0]);
const { radius } = getCollider(other, collider).shape;
assert.deepEqual([collider, radius], [1, 9]);
console.log(collider, radius);
```
**Out[6]=**
```text
1 9
```

## See Also

See [`shapeCastAll`](shapeCastAll.md) for all hits, [`visitShapeHits`](visitShapeHits.md) for a visitor, [`raycast`](raycast.md) for a ray, and [`moveCharacter`](../dynamics/moveCharacter.md) for a sliding character.

[`shapeCastAll`](shapeCastAll.md) · [`visitShapeHits`](visitShapeHits.md) · [`raycast`](raycast.md) · [`moveCharacter`](../dynamics/moveCharacter.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L698`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L698)

<!-- END GENERATED -->
