[PhysJS Reference](../../index.md) / [Collision](index.md) / visitShapeHits

# visitShapeHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:729`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L729)

**Usage**

```ts
visitShapeHits(world, shape, origin, displacement, visitor, options?)
```

`visitShapeHits(world, shape, origin, displacement, visitor, options?)` moves a convex shape along `displacement` and calls `visitor` with the first hit of each collider. The visitor controls how the search continues.

## Import

```ts
import { visitShapeHits } from '@danielsimonjr/physjs';
```

## Details

- The calls are in collider order, not in distance order.
- A hit has `collider`, `body`, `fraction` (0 to 1 of the motion), `distance` (m), the obstacle `point`, the `shapePoint` on the moving shape, the unit `normal` that points from the obstacle to the shape, and `initialOverlap`.
- The visitor returns a number. -1 ignores the hit, 0 stops the search, 1 continues, and a value between 0 and 1 limits the rest of the search to that fraction of the full translation. Another value throws a `RangeError`.
- The result is `{ visited, accepted, maxFraction, stopped }`. `accepted` counts the calls that did not return -1. `maxFraction` is the last limit.
- `options` can have a start `rotation`, a `skin` (m) at which the cast stops before the surface, `skipInitial`, `slide`, and the fields of a query filter.
- `angularDisplacement` turns the shape during the motion: `[angle]` in 2-D, or the rotation vector `axis * angle` in 3-D, in world axes and radians. The turn is about `pivot`, a world point, which is the shape origin by default. `endRotation` is an alternative.
- Do not change the world in the visitor.
- Sensors are found, unless the filter excludes them.
- The hits and the visitor calls give collider and body handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.

### TypeScript signatures

```ts
function visitShapeHits(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, visitor: (hit: ShapeCastHit) => number, options?: CastOptions): CastVisit
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, shapeCast, visitShapeHits } from '@danielsimonjr/physjs';
```

### Basic Examples

Visit all hits of a circle that moves 20 m. The distances are 3, 8 and 13 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const distances = [];
visitShapeHits(world, shape, [0, 0], [20, 0], (hit) => {
  distances.push(hit.distance);
  return 1;
});
assert.equal(distances.length, 3);
assert.ok([3, 8, 13].every((x, i) => Math.abs(distances[i] - x) < 1e-6));
console.log(distances.map((x) => x.toFixed(4)));
```
**Out[1]=**
```text
["3.0000","8.0000","13.0000"]
```

### Scope

Return 0 to stop at the first collider that meets a condition. Here 1 call is made.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const stats = visitShapeHits(world, shape, [0, 0], [20, 0], () => 0);
assert.deepEqual([stats.visited, stats.stopped, stats.maxFraction], [1, true, 0]);
console.log(stats.visited, stats.stopped, stats.maxFraction);
```
**Out[2]=**
```text
1 true 0
```

### Properties and Relations

Return the fraction to find the nearest hit, as `shapeCast` does. The distance is 3 m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
let nearest;
visitShapeHits(world, shape, [0, 0], [20, 0], (hit) => {
  nearest = hit;
  return hit.fraction;
});
const direct = shapeCast(world, shape, [0, 0], [20, 0]);
assert.equal(nearest.collider, direct.collider);
assert.ok(Math.abs(nearest.distance - 3) < 1e-6);
console.log(nearest.collider === direct.collider, nearest.distance.toFixed(4));
```
**Out[3]=**
```text
true 3.0000
```

### Possible Issues

The limit is a fraction, not a distance. A return value of 3 throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
let message = '';
try {
  visitShapeHits(world, shape, [0, 0], [20, 0], () => 3);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: visitor must return -1 or a fraction in [0, 1]');
console.log(message);
```
**Out[4]=**
```text
RangeError: visitor must return -1 or a fraction in [0, 1]
```

A hit handle carries no world identity. The handle 1 also names the unrelated first collider of another world.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const other = createWorld({ dims: 2 });
addCollider(other, addBody(other, { type: 'static' }), { shape: { type: 'circle', radius: 9 }, density: 1 });
let handle;
visitShapeHits(world, shape, [0, 0], [20, 0], (hit) => {
  handle = hit.collider;
  return 0;
});
const { radius } = getCollider(other, handle).shape;
assert.deepEqual([handle, radius], [1, 9]);
console.log(handle, radius);
```
**Out[5]=**
```text
1 9
```

## See Also

See [`shapeCast`](shapeCast.md) for the first hit, [`shapeCastAll`](shapeCastAll.md) for a sorted list, and [`visitRayHits`](visitRayHits.md) for a ray.

[`shapeCast`](shapeCast.md) · [`shapeCastAll`](shapeCastAll.md) · [`visitRayHits`](visitRayHits.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L729`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L729)

<!-- END GENERATED -->
