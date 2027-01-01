[PhysJS Reference](../../index.md) / [World](index.md) / getGravityScale

# getGravityScale

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:330`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L330)

**Usage**

```ts
getGravityScale(world, body)
```

Read the per-body multiplier applied to world gravity.

## Import

```ts
import { getGravityScale } from '@danielsimonjr/physjs';
```

## Details

- The function reads the stored gravity scale for a live body handle.
- `addBody` can initialize the gravity scale. `setGravityScale` changes the scale and wakes the body.
- The getter requires a live handle. A handle for a removed body is invalid.

### TypeScript signatures

```ts
function getGravityScale(world: World, body: BodyHandle): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getGravityScale, createWorld, addBody, removeBody, setGravityScale } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the default multiplier of a new dynamic body.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic' });
const scale = getGravityScale(world, body);
assert.equal(scale, 1);
console.log(scale);
```
**Out[1]=**
```text
1
```

### Scope

Read a scale supplied when the body was created.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic', gravityScale: 0.25 });
const scale = getGravityScale(world, body);
assert.equal(scale, 0.25);
console.log(scale);
```
**Out[2]=**
```text
0.25
```

### Properties and Relations

Changing one body's scale preserves another body's scale.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic' });
const other = addBody(world, { type: 'dynamic' });
setGravityScale(world, body, 0);
const a = getGravityScale(world, body);
const b = getGravityScale(world, other);
assert.equal(a, 0);
assert.equal(b, 1);
console.log(a, b);
```
**Out[3]=**
```text
0 1
```

### Possible Issues

Discard a body handle when you remove the body.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic' });
removeBody(world, body);
assert.throws(() => getGravityScale(world, body), RangeError);
console.log('removed body rejected');
```
**Out[4]=**
```text
removed body rejected
```

## See Also

[`setGravityScale`](setGravityScale.md) · [`getGravity`](getGravity.md) · [`addBody`](addBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L330`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L330)

<!-- END GENERATED -->
