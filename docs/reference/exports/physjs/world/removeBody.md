[PhysJS Reference](../../index.md) / [World](index.md) / removeBody

# removeBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:209`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L209)

**Usage**

```ts
removeBody(world, handle)
```

`removeBody(world, handle)` removes a body with its colliders, chains, voxel grids and joints. The handle is then no longer valid.

## Import

```ts
import { removeBody } from '@danielsimonjr/physjs';
```

## Details

- The locks, the persistent load, the additional mass, the solver options and a pending target of the body are also removed.
- The slot of the body gets a new generation. A later body can use the slot, but it gets a different handle, so an old copy of the handle does not name the new body.
- Bodies in contact with a solid collider of the body wake.
- A pair that had a begin event gets its `contactEnd` or `sensorEnd` event from the next `step`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function removeBody(world: World, handle: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, bodyCount, createWorld, getCollider, hasBody, removeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove a body. The number of bodies changes from 1 to 0.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const before = bodyCount(world);
removeBody(world, body);
const after = bodyCount(world);
assert.deepEqual([before, after], [1, 0]);
console.log([before, after]);
```
**Out[1]=**
```text
[1,0]
```

### Scope

The collider of the body is also removed.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeBody(world, body);
const record = getCollider(world, h);
assert.equal(record, undefined);
console.log(record === undefined);
```
**Out[2]=**
```text
true
```

### Properties and Relations

A new body uses the slot again with a new generation. The handles are 0 and 16777216 = 2^24.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const first = addBody(world, { type: 'static' });
removeBody(world, first);
const second = addBody(world, { type: 'static' });
assert.deepEqual([first, second], [0, 2 ** 24]);
assert.equal(hasBody(world, first), false);
console.log([first, second]);
```
**Out[3]=**
```text
[0,16777216]
```

### Possible Issues

A second removal throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
removeBody(world, body);
let message = '';
try {
  removeBody(world, body);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: body handle 0 is stale or not from this world');
console.log(message);
```
**Out[4]=**
```text
RangeError: body handle 0 is stale or not from this world
```

The message names another world, but the check cannot detect one. A handle from world `a` removes the unrelated first body of world `b`. The counts are 1 and 0.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'dynamic', mass: 1 });
removeBody(b, fromA);
const counts = [bodyCount(a), bodyCount(b)];
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[5]=**
```text
[1,0]
```

## See Also

See [`addBody`](addBody.md), [`hasBody`](hasBody.md) to test a handle, [`setBodyEnabled`](setBodyEnabled.md) to pause a body, and [`removeCollider`](removeCollider.md).

[`addBody`](addBody.md) · [`hasBody`](hasBody.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`removeCollider`](removeCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L209`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L209)

<!-- END GENERATED -->
