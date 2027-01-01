[PhysJS Reference](../../index.md) / [World](index.md) / setHeightfieldHoles

# setHeightfieldHoles

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:428`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/heightfields.ts#L428)

**Usage**

```ts
setHeightfieldHoles(world, handle, holes)
```

Replace the hole mask of a live heightfield, or clear it with `undefined`.

## Import

```ts
import { setHeightfieldHoles } from '@danielsimonjr/physjs';
```

## Details

- Each mask entry describes a cell. A planar heightfield uses a flat mask and a spatial heightfield uses rows of cells.
- A hole omits cell collider parts. The function rebuilds the parts using the new mask.
- Passing `undefined` removes the explicit hole mask. Cells still need valid height samples to produce colliders.

### TypeScript signatures

```ts
function setHeightfieldHoles(world: World, handle: HeightfieldHandle, holes: readonly boolean[] | readonly (readonly boolean[])[] | undefined): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { setHeightfieldHoles, createWorld, addBody, addHeightfield, getHeightfieldColliders, hasHeightfield } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove the first of two planar cell colliders.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
setHeightfieldHoles(world, field, [true, false]);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 1);
console.log(parts.length);
```
**Out[1]=**
```text
1
```

### Scope

For a spatial heightfield made from two rows of samples, use a mask row for the row of cells.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0, 0], [0, 0, 0]]);
setHeightfieldHoles(world, field, [[true, false]]);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
console.log(parts.length);
```
**Out[2]=**
```text
2
```

### Properties and Relations

Clear a mask to restore the missing cell without replacing the heightfield handle.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
setHeightfieldHoles(world, field, [true, false]);
setHeightfieldHoles(world, field, undefined);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
assert.equal(hasHeightfield(world, field), true);
console.log(parts.length);
```
**Out[3]=**
```text
2
```

### Possible Issues

A planar mask must have one entry per cell.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
assert.throws(() => setHeightfieldHoles(world, field, [true]), RangeError);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
console.log(parts.length);
```
**Out[4]=**
```text
2
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md) · [`setHeightfieldHeights`](setHeightfieldHeights.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L428`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/heightfields.ts#L428)

<!-- END GENERATED -->
