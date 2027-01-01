[PhysJS Reference](../../index.md) / [World](index.md) / getRotation

# getRotation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:349`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L349)

**Usage**

```ts
getRotation(world, body, out)
```

Read a body's orientation in the world.

## Import

```ts
import { getRotation } from '@danielsimonjr/physjs';
```

## Details

- A 3-D world returns a unit quaternion in `[w, x, y, z]` order. A 2-D world returns a one-element array with the angle about positive z, in radians.
- Pass an output array to reuse it. The getter writes the required components and returns the supplied array.
- An undersized output array throws a `TypeError`.

### TypeScript signatures

```ts
function getRotation(world: World, handle: BodyHandle): number[]
function getRotation<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getRotation, createWorld, addBody, setRotation } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the identity quaternion of a spatial body.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const rotation = getRotation(world, body);
assert.deepEqual(rotation, [1, 0, 0, 0]);
console.log(JSON.stringify(rotation));
```
**Out[1]=**
```text
[1,0,0,0]
```

### Scope

Read a planar body's angle in radians.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
setRotation(world, body, [Math.PI / 2]);
const rotation = getRotation(world, body);
assert.equal(rotation.length, 1);
assert.ok(Math.abs(rotation[0] - Math.PI / 2) < 1e-12);
console.log(rotation[0].toFixed(6));
```
**Out[2]=**
```text
1.570796
```

### Properties and Relations

Use a caller-owned output buffer for a quaternion.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const out = new Float64Array(4);
const rotation = getRotation(world, body, out);
assert.equal(rotation, out);
assert.deepEqual(Array.from(out), [1, 0, 0, 0]);
console.log(JSON.stringify(Array.from(out)));
```
**Out[3]=**
```text
[1,0,0,0]
```

### Possible Issues

A spatial output buffer must have room for four components.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
assert.throws(() => getRotation(world, body, new Float64Array(3)), TypeError);
console.log('undersized buffer rejected');
```
**Out[4]=**
```text
undersized buffer rejected
```

## See Also

[`setRotation`](setRotation.md) · [`getPosition`](getPosition.md) · [`getAngularVelocity`](getAngularVelocity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L349`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L349)

<!-- END GENERATED -->
