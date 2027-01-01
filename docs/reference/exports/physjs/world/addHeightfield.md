[PhysJS Reference](../../index.md) / [World](index.md) / addHeightfield

# addHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:250`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/heightfields.ts#L250)

**Usage**

```ts
addHeightfield(world, body, heights, options)
```

Attach an editable heightfield to an existing rigid body and return its heightfield handle.

## Import

```ts
import { addHeightfield } from '@danielsimonjr/physjs';
```

## Details

- In a 2-D world, use a flat array of height samples. Adjacent samples define cells.
- In a 3-D world, use rows of height samples. The generator builds triangle collider parts for each non-hole cell.
- Use the returned heightfield handle to query or edit the heightfield and its collider parts.

### TypeScript signatures

```ts
function addHeightfield(world: World, body: BodyHandle, heights: NumericInput | readonly NumericInput[], options?: HeightfieldOptions | Heightfield2dOptions): HeightfieldHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addHeightfield, createWorld, addBody, getBodyHeightfields, getHeightfield, getHeightfieldColliders, getParentHeightfield } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a planar heightfield and read its stored samples.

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

In a spatial world, a single filled cell generates two triangle colliders.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0], [0, 0]]);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
console.log(parts.length);
```
**Out[2]=**
```text
2
```

### Properties and Relations

Use a generated collider handle to look up the owning heightfield.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
assert.ok(parts.every((part) => getParentHeightfield(world, part) === field));
console.log(parts.length);
```
**Out[3]=**
```text
2
```

### Possible Issues

Spacing must be positive. A rejected creation adds no heightfield.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
assert.throws(() => addHeightfield(world, body, [0, 0], { spacing: 0 }), RangeError);
assert.deepEqual(getBodyHeightfields(world, body), []);
const field = addHeightfield(world, body, [0, 0]);
assert.deepEqual(getBodyHeightfields(world, body), [field]);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 1);
console.log(parts.length);
```
**Out[4]=**
```text
1
```

## See Also

[`getHeightfield`](getHeightfield.md) · [`setHeightfieldHeights`](setHeightfieldHeights.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L250`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/heightfields.ts#L250)

<!-- END GENERATED -->
