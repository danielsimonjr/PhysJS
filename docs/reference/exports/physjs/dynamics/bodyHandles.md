[PhysJS Reference](../../index.md) / [Dynamics](index.md) / bodyHandles

# bodyHandles

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:170`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/actions.ts#L170)

**Usage**

```ts
bodyHandles(world)
```

`bodyHandles(world)` returns a new array with the handle of each live body of `world`, in slot order.

## Import

```ts
import { bodyHandles } from '@danielsimonjr/physjs';
```

## Details

- The list includes disabled bodies and sleeping bodies. Only removal takes a body out of the list.
- Slot order is not always creation order. `addBody` uses a released slot again before it takes a new slot, so a new body can come before an older body.
- A handle packs the slot index and the generation of the slot: `generation * 2^24 + index`. The handle of a body in a reused slot is different from the handle of the removed body.
- The array is a copy. A change of the array does not change the world, and a later change of the world does not change the array.
- The number of handles is equal to `bodyCount(world)`.
- A handle holds no world identity. Use each handle only with the world that made it.

### TypeScript signatures

```ts
function bodyHandles(world: World): BodyHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, bodyCount, bodyHandles, createWorld, getBodyType, getMass, removeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

List the handles of 2 bodies.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1 });
const handles = bodyHandles(world);
assert.deepEqual(handles, [a, b]);
assert.deepEqual(handles, [0, 1]);
console.log(handles);
```
**Out[1]=**
```text
[0,1]
```

### Scope

Use the list to visit all bodies. The total mass of the dynamic bodies is 5 kg.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 2 });
addBody(world, { type: 'dynamic', mass: 3 });
addBody(world, { type: 'static' });
const total = bodyHandles(world)
  .filter((h) => getBodyType(world, h) === 'dynamic')
  .reduce((sum, h) => sum + getMass(world, h), 0);
assert.equal(total, 5);
console.log(total);
```
**Out[2]=**
```text
5
```

### Properties and Relations

A disabled body stays in the list. The count is equal to `bodyCount`: 2.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1, enabled: false });
addBody(world, { type: 'dynamic', mass: 1 });
const counts = [bodyHandles(world).length, bodyCount(world)];
assert.deepEqual(counts, [2, 2]);
console.log(counts);
```
**Out[3]=**
```text
[2,2]
```

### Possible Issues

A new body can take the slot of a removed body. The new handle 16777216 = 2^24 comes before the older handle 1.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const first = addBody(world, { type: 'static' });
addBody(world, { type: 'static' });
removeBody(world, first);
addBody(world, { type: 'static' });
const handles = bodyHandles(world);
assert.deepEqual(handles, [2 ** 24, 1]);
console.log(handles);
```
**Out[4]=**
```text
[16777216,1]
```

A handle carries no world identity. The first body of each new world has the handle 0, so the lists of 2 worlds can be equal.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
addBody(a, { type: 'static' });
addBody(b, { type: 'dynamic', mass: 1 });
const lists = [bodyHandles(a), bodyHandles(b)];
assert.deepEqual(lists, [[0], [0]]);
console.log(lists);
```
**Out[5]=**
```text
[[0],[0]]
```

## See Also

See [`bodyCount`](../world/bodyCount.md) for the number of bodies, [`hasBody`](../world/hasBody.md) to test one handle, [`addBody`](../world/addBody.md) and [`removeBody`](../world/removeBody.md) to change the list.

[`bodyCount`](../world/bodyCount.md) · [`hasBody`](../world/hasBody.md) · [`addBody`](../world/addBody.md) · [`removeBody`](../world/removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L170`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/actions.ts#L170)

<!-- END GENERATED -->
