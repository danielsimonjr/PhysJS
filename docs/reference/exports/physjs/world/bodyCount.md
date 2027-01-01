[PhysJS Reference](../../index.md) / [World](index.md) / bodyCount

# bodyCount

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:290`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/bodies.ts#L290)

**Usage**

```ts
bodyCount(world)
```

`bodyCount(world)` returns the number of live bodies in `world`.

## Import

```ts
import { bodyCount } from '@danielsimonjr/physjs';
```

## Details

- The count includes static, disabled and sleeping bodies.
- The value is a stored counter, so the call does not scan the bodies.
- It is different from `world.bodies.size`, which is the number of slots that were ever used, and from `world.bodies.capacity`, which is the number of allocated slots.
- It is equal to `bodyHandles(world).length`.

### TypeScript signatures

```ts
function bodyCount(world: World): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, bodyCount, bodyHandles, createWorld, removeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Count 2 bodies.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'static' });
addBody(world, { type: 'dynamic', mass: 1 });
const count = bodyCount(world);
assert.equal(count, 2);
console.log(count);
```
**Out[1]=**
```text
2
```

### Scope

A disabled body counts. The result is 1.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1, enabled: false });
const count = bodyCount(world);
assert.equal(count, 1);
console.log(count);
```
**Out[2]=**
```text
1
```

### Properties and Relations

The count is equal to the length of the handle list: 3.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
for (let i = 0; i < 3; i++) addBody(world, { type: 'static' });
const counts = [bodyCount(world), bodyHandles(world).length];
assert.deepEqual(counts, [3, 3]);
console.log(counts);
```
**Out[3]=**
```text
[3,3]
```

### Possible Issues

After a removal, the count is 1 but the store still has 2 used slots.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const first = addBody(world, { type: 'static' });
addBody(world, { type: 'static' });
removeBody(world, first);
const result = [bodyCount(world), world.bodies.size];
assert.deepEqual(result, [1, 2]);
console.log(result);
```
**Out[4]=**
```text
[1,2]
```

## See Also

See [`bodyHandles`](../dynamics/bodyHandles.md), [`hasBody`](hasBody.md), [`addBody`](addBody.md) and [`removeBody`](removeBody.md).

[`bodyHandles`](../dynamics/bodyHandles.md) · [`hasBody`](hasBody.md) · [`addBody`](addBody.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L290`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/bodies.ts#L290)

<!-- END GENERATED -->
