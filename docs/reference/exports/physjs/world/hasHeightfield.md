[PhysJS Reference](../../index.md) / [World](index.md) / hasHeightfield

# hasHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:594`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/heightfields.ts#L594)

**Usage**

```ts
hasHeightfield(world, handle)
```

Test whether a heightfield handle is present in the given world's heightfield store.

## Import

```ts
import { hasHeightfield } from '@danielsimonjr/physjs';
```

## Details

- The function returns a boolean from the heightfield store. A world with no store returns `false`.
- A heightfield's existence is independent of the number of active cell colliders.
- After `removeHeightfield`, the deleted handle no longer names a live heightfield.

### TypeScript signatures

```ts
function hasHeightfield(world: World, handle: HeightfieldHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { hasHeightfield, createWorld, addBody, addHeightfield, getHeightfieldColliders, getHeightfield, removeHeightfield, setHeightfieldHoles } from '@danielsimonjr/physjs';
```

### Basic Examples

Test a newly attached heightfield.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const present = hasHeightfield(world, field);
assert.equal(present, true);
console.log(present);
```
**Out[1]=**
```text
true
```

### Scope

A live heightfield can have no colliders when all cells are holes.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
setHeightfieldHoles(world, field, [true, true]);
const parts = getHeightfieldColliders(world, field);
const present = hasHeightfield(world, field);
assert.equal(parts.length, 0);
assert.equal(present, true);
console.log(present, parts.length);
```
**Out[2]=**
```text
true 0
```

### Properties and Relations

For a live handle, `getHeightfield` also finds the stored record.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0], [0, 0]]);
const present = hasHeightfield(world, field);
const recordFound = getHeightfield(world, field) !== undefined;
assert.equal(present, true);
assert.equal(recordFound, present);
console.log(present, recordFound);
```
**Out[3]=**
```text
true true
```

### Possible Issues

A removed heightfield no longer passes the test.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
removeHeightfield(world, field);
const present = hasHeightfield(world, field);
assert.equal(present, false);
console.log(present);
```
**Out[4]=**
```text
false
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getHeightfield`](getHeightfield.md) · [`removeHeightfield`](removeHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L594`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/heightfields.ts#L594)

<!-- END GENERATED -->
