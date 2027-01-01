[PhysJS Reference](../../index.md) / [World](index.md) / setHeightfieldHeights

# setHeightfieldHeights

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:401`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/heightfields.ts#L401)

**Usage**

```ts
setHeightfieldHeights(world, handle, heights)
```

Replace a live heightfield's samples and update the corresponding collider parts.

## Import

```ts
import { setHeightfieldHeights } from '@danielsimonjr/physjs';
```

## Details

- Use a flat array for a planar heightfield or rows for a spatial heightfield. The replacement must match the stored sample dimensions.
- The function rebuilds cell geometry and passes the previous per-cell handles to the collider update.
- Surviving collider parts keep their handles.

### TypeScript signatures

```ts
function setHeightfieldHeights(world: World, handle: HeightfieldHandle, heights: NumericInput | readonly NumericInput[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { setHeightfieldHeights, createWorld, addBody, addHeightfield, getHeightfield, getHeightfieldColliders } from '@danielsimonjr/physjs';
```

### Basic Examples

Replace a planar ridge with a taller ridge.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
setHeightfieldHeights(world, field, [0, 2, 0]);
const data = getHeightfield(world, field);
assert.ok(data);
const samples = Array.from(data.heights);
assert.deepEqual(samples, [0, 2, 0]);
console.log(JSON.stringify(samples));
```
**Out[1]=**
```text
[0,2,0]
```

### Scope

Replace the samples of a spatial field with rows of the same size.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0], [0, 0]]);
setHeightfieldHeights(world, field, [[1, 2], [3, 4]]);
const data = getHeightfield(world, field);
assert.ok(data);
const samples = Array.from(data.heights);
assert.deepEqual(samples, [1, 2, 3, 4]);
console.log(JSON.stringify(samples));
```
**Out[2]=**
```text
[1,2,3,4]
```

### Properties and Relations

A height-only edit preserves the collider handles of the surviving segments.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const before = getHeightfieldColliders(world, field);
setHeightfieldHeights(world, field, [0, 2, 0]);
const after = getHeightfieldColliders(world, field);
assert.equal(after.length, 2);
assert.deepEqual(after, before);
console.log(after.length);
```
**Out[3]=**
```text
2
```

### Possible Issues

A wrong-size replacement leaves the samples unchanged.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
assert.throws(() => setHeightfieldHeights(world, field, [0, 2]), RangeError);
const data = getHeightfield(world, field);
assert.ok(data);
const samples = Array.from(data.heights);
assert.deepEqual(samples, [0, 1, 0]);
console.log(JSON.stringify(samples));
```
**Out[4]=**
```text
[0,1,0]
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getHeightfield`](getHeightfield.md) · [`setHeightfieldHoles`](setHeightfieldHoles.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L401`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/heightfields.ts#L401)

<!-- END GENERATED -->
