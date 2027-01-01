[PhysJS Reference](../../index.md) / [World](index.md) / getGravity

# getGravity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:157`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L157)

**Usage**

```ts
getGravity(world)
```

Read a copy of the world gravity vector in meters per second squared.

## Import

```ts
import { getGravity } from '@danielsimonjr/physjs';
```

## Details

- A 2-D world returns `[gx, gy]`. A 3-D world returns `[gx, gy, gz]`.
- The function allocates an array. A change to the returned array has no effect on the world.
- Configure gravity when you create the world or change it with `setGravity`.

### TypeScript signatures

```ts
function getGravity(world: World): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getGravity, createWorld, setGravity } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a planar gravity vector.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const gravity = getGravity(world);
assert.deepEqual(gravity, [0, -8]);
console.log(JSON.stringify(gravity));
```
**Out[1]=**
```text
[0,-8]
```

### Scope

Read all three components of spatial gravity.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [1, -8, 2] });
const gravity = getGravity(world);
assert.deepEqual(gravity, [1, -8, 2]);
console.log(JSON.stringify(gravity));
```
**Out[2]=**
```text
[1,-8,2]
```

### Properties and Relations

Read the new vector after a gravity change.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
setGravity(world, [3, -4]);
const gravity = getGravity(world);
assert.deepEqual(gravity, [3, -4]);
console.log(JSON.stringify(gravity));
```
**Out[3]=**
```text
[3,-4]
```

### Possible Issues

Editing a returned array has no effect on gravity.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const copy = getGravity(world);
copy[1] = 0;
const current = getGravity(world);
assert.deepEqual(current, [0, -8]);
console.log(JSON.stringify(current));
```
**Out[4]=**
```text
[0,-8]
```

## See Also

[`createWorld`](createWorld.md) · [`setGravity`](setGravity.md) · [`getGravityScale`](getGravityScale.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L157`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L157)

<!-- END GENERATED -->
