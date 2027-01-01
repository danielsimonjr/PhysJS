[PhysJS Reference](../../index.md) / [World](index.md) / getAxisLocks

# getAxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L120)

**Usage**

```ts
getAxisLocks(world, body)
```

`getAxisLocks(world, body)` returns `{ translation, rotation }`: a copy of the axis locks of a body.

## Import

```ts
import { getAxisLocks } from '@danielsimonjr/physjs';
```

## Details

- `translation` is an array of booleans, one for each world axis of the world.
- `rotation` is `true` when all rotation is locked and `false` when it is free. When only some axes are locked, it is an array `[x, y, z]`.
- A body without locks gives all `false`. This includes static and kinematic bodies.
- The result can be given to `setAxisLocks` to copy the locks to another body.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getAxisLocks(world: World, body: BodyHandle): Required<AxisLocks>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getAxisLocks, setAxisLocks } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the locks of a new body.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const locks = getAxisLocks(world, body);
assert.deepEqual(locks, { translation: [false, false], rotation: false });
console.log(locks);
```
**Out[1]=**
```text
{"translation":[false,false],"rotation":false}
```

### Scope

Partial rotation locks come back as an array of 3 flags.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: [true, false, true] });
const { rotation } = getAxisLocks(world, body);
assert.deepEqual(rotation, [true, false, true]);
console.log(rotation);
```
**Out[2]=**
```text
[true,false,true]
```

### Properties and Relations

Copy the locks of one body to another body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const first = addBody(world, { type: 'dynamic', mass: 1 });
const second = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, first, { translation: [true, false], rotation: true });
setAxisLocks(world, second, getAxisLocks(world, first));
const locks = getAxisLocks(world, second);
assert.deepEqual(locks, { translation: [true, false], rotation: true });
console.log(locks);
```
**Out[3]=**
```text
{"translation":[true,false],"rotation":true}
```

### Possible Issues

The form can differ from the input. An array with all flags set comes back as `true`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: [true, true, true] });
const { rotation } = getAxisLocks(world, body);
assert.equal(rotation, true);
console.log(rotation);
```
**Out[4]=**
```text
true
```

A handle carries no world identity. The handle from world `a` reads the locks of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setAxisLocks(b, other, { rotation: true });
const { rotation } = getAxisLocks(b, fromA);
assert.equal(rotation, true);
console.log(rotation);
```
**Out[5]=**
```text
true
```

## See Also

See [`setAxisLocks`](setAxisLocks.md) to change the locks, and [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) for their effect.

[`setAxisLocks`](setAxisLocks.md) · [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L120)

<!-- END GENERATED -->
