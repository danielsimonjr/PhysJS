[PhysJS Reference](../../index.md) / [Collision](index.md) / visitRayHits

# visitRayHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:297`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/queries.ts#L297)

**Usage**

```ts
visitRayHits(world, origin, translation, visitor, filter?)
```

`visitRayHits(world, origin, translation, visitor, filter?)` calls `visitor` for each collider that the segment from `origin` to `origin + translation` hits. The visitor controls how the search continues.

## Import

```ts
import { visitRayHits } from '@danielsimonjr/physjs';
```

## Details

- The calls are in collider order, not in distance order. Use the fraction to keep the nearest hit, or use `raycast`.
- Each hit has `collider`, `body`, `distance` (m), `fraction` of the translation, `point` and the `normal`. The normal faces the ray and has unit length, except for a ray that starts inside a solid with `rayConvention: "rapier"`.
- The visitor returns a number. -1 ignores the hit, 0 stops the search, 1 continues, and a value between 0 and 1 limits the rest of the search to that fraction of the full translation. Another value throws a `RangeError`.
- The result is `{ visited, accepted, maxFraction, stopped }`. `accepted` counts the calls that did not return -1. `maxFraction` is the last limit.
- A ray that starts inside a solid gives a hit at distance 0. `skipInitial: true` skips it, and `solid: false` finds the exit instead.
- The length of `translation` is the length of the segment. A zero vector throws a `RangeError`.
- `filter` can exclude a body, a collider, sensors, or body types, and can hold `flags`, `groups` and a `predicate`. Disabled colliders are never found.
- Do not change the world in the visitor.
- The hits and the visitor calls give collider and body handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.

### TypeScript signatures

```ts
function visitRayHits(world: World, origin: NumericInput, translation: NumericInput, visitor: (hit: RayCastHit) => number, filter?: RayOptions): CastVisit
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, raycast, visitRayHits } from '@danielsimonjr/physjs';
```

### Basic Examples

Visit all hits on a segment of 20 m. The distances are 4, 9 and 14 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const distances = [];
visitRayHits(world, [0, 0], [20, 0], (hit) => {
  distances.push(hit.distance);
  return 1;
});
assert.ok([4, 9, 14].every((x, i) => Math.abs(distances[i] - x) < 1e-9));
assert.equal(distances.length, 3);
console.log(distances.map((x) => x.toFixed(6)));
```
**Out[1]=**
```text
["4.000000","9.000000","14.000000"]
```

### Scope

Return the fraction to keep only nearer hits. The hits behind the first circle are then not visited: the count is 1.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const stats = visitRayHits(world, [0, 0], [20, 0], (hit) => hit.fraction);
assert.equal(stats.visited, 1);
assert.ok(Math.abs(stats.maxFraction - 0.2) < 1e-9);
console.log(stats.visited, stats.maxFraction.toFixed(6));
```
**Out[2]=**
```text
1 0.200000
```

Return -1 to ignore a hit. All 3 hits are visited and 2 are accepted.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const stats = visitRayHits(world, [0, 0], [20, 0], (hit) => (hit.collider === mid ? -1 : 1));
assert.deepEqual([stats.visited, stats.accepted], [3, 2]);
console.log(stats.visited, stats.accepted);
```
**Out[3]=**
```text
3 2
```

### Properties and Relations

The nearest visited hit is the result of `raycast` for the same length: 4 m.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
let nearest;
visitRayHits(world, [0, 0], [20, 0], (hit) => {
  nearest = hit;
  return hit.fraction;
});
const direct = raycast(world, [0, 0], [1, 0], 20);
assert.equal(nearest.collider, direct.collider);
assert.ok(Math.abs(nearest.distance - 4) < 1e-9 && Math.abs(direct.distance - 4) < 1e-9);
console.log(nearest.collider === direct.collider, direct.distance.toFixed(6));
```
**Out[4]=**
```text
true 4.000000
```

### Possible Issues

The first call is not always the nearest hit. The collider at 14 m was added first here, so it is visited first.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
for (const x of [15, 5]) addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 });
const distances = [];
visitRayHits(world, [0, 0], [20, 0], (hit) => {
  distances.push(hit.distance);
  return 1;
});
assert.ok([14, 4].every((x, i) => Math.abs(distances[i] - x) < 1e-9));
console.log(distances.map((x) => x.toFixed(6)));
```
**Out[5]=**
```text
["14.000000","4.000000"]
```

A boolean is not a valid response.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
let message = '';
try {
  visitRayHits(world, [0, 0], [20, 0], () => true);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: visitor must return -1 or a fraction in [0, 1]');
console.log(message);
```
**Out[6]=**
```text
RangeError: visitor must return -1 or a fraction in [0, 1]
```

A hit handle carries no world identity. The handle 1 of this world also names the unrelated first collider of another world.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const other = createWorld({ dims: 2 });
const h = addCollider(other, addBody(other, { type: 'static' }), { shape: { type: 'circle', radius: 9 }, density: 1 });
let hitHandle;
visitRayHits(world, [0, 0], [20, 0], (hit) => {
  hitHandle = hit.collider;
  return 0;
});
const { radius } = getCollider(other, hitHandle).shape;
assert.deepEqual([h, hitHandle, radius], [1, 1, 9]);
console.log(hitHandle, radius);
```
**Out[7]=**
```text
1 9
```

## See Also

See [`raycast`](raycast.md) for the nearest hit, [`raycastAll`](raycastAll.md) for a sorted list, and [`visitShapeHits`](visitShapeHits.md) for a moving shape.

[`raycast`](raycast.md) · [`raycastAll`](raycastAll.md) · [`visitShapeHits`](visitShapeHits.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L297`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/queries.ts#L297)

<!-- END GENERATED -->
