[PhysJS Reference](../../index.md) / [World](index.md) / getHeightfield

# getHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:585`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/heightfields.ts#L585)

**Usage**

```ts
getHeightfield(world, handle)
```

Read an independent copy of a heightfield record, or get `undefined` for an unknown or stale handle.

## Import

```ts
import { getHeightfield } from '@danielsimonjr/physjs';
```

## Details

- The function looks up the heightfield in the world's heightfield store and clones the record.
- In 2-D, the record stores a flat height array and the sample count.
- Removing the heightfield deletes its store entry.

### TypeScript signatures

```ts
function getHeightfield(world: World, handle: HeightfieldHandle): HeightfieldRecord | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getHeightfield, createWorld, addBody, addHeightfield, hasHeightfield, removeHeightfield } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the samples of a planar heightfield.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const data = getHeightfield(world, field);
assert.ok(data);
const samples = Array.from(data.heights);
assert.deepEqual(samples, [0, 1, 0]);
console.log(JSON.stringify(samples));
```
**Out[1]=**
```text
[0,1,0]
```

### Scope

Inspect the owning body and dimensionality of a spatial heightfield.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0], [0, 0]]);
const data = getHeightfield(world, field);
assert.ok(data);
assert.equal(data.body, body);
assert.equal(data.dims, 3);
console.log(data.dims);
```
**Out[2]=**
```text
3
```

### Properties and Relations

Changing the copied height array does not change the stored heightfield.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const copy = getHeightfield(world, field);
assert.ok(copy);
copy.heights[1] = 5;
const current = getHeightfield(world, field);
assert.ok(current);
assert.equal(current.heights[1], 1);
console.log(current.heights[1]);
```
**Out[3]=**
```text
1
```

### Possible Issues

A removed handle returns undefined.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
removeHeightfield(world, field);
const data = getHeightfield(world, field);
assert.equal(data, undefined);
assert.equal(hasHeightfield(world, field), false);
console.log(String(data));
```
**Out[4]=**
```text
undefined
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`hasHeightfield`](hasHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L585`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/heightfields.ts#L585)

<!-- END GENERATED -->
