[PhysJS Reference](../../index.md) / [World](index.md) / removeHeightfield

# removeHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:621`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/heightfields.ts#L621)

**Usage**

```ts
removeHeightfield(world, handle)
```

Detach a heightfield and remove the collider parts it owns.

## Import

```ts
import { removeHeightfield } from '@danielsimonjr/physjs';
```

## Details

- The function resolves the live heightfield before removing its collider parts.
- The removed field's record is deleted. `hasHeightfield` returns `false` and `getHeightfield` returns `undefined` for that handle.
- Other colliders attached to the same body are retained.

### TypeScript signatures

```ts
function removeHeightfield(world: World, handle: HeightfieldHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { removeHeightfield, createWorld, addBody, addHeightfield, hasHeightfield, getHeightfieldColliders, getParentHeightfield, getBodyHeightfields } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove a planar heightfield and test its former handle.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
removeHeightfield(world, field);
const present = hasHeightfield(world, field);
assert.equal(present, false);
console.log(present);
```
**Out[1]=**
```text
false
```

### Scope

Remove a spatial heightfield and check that its former triangle colliders have no parent.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0], [0, 0]]);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
removeHeightfield(world, field);
assert.ok(parts.every((part) => getParentHeightfield(world, part) === undefined));
console.log(parts.length);
```
**Out[2]=**
```text
2
```

### Properties and Relations

A second heightfield attached to the same body remains present.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const other = addHeightfield(world, body, [0, 0], { origin: [10, 0] });
removeHeightfield(world, field);
const remaining = getBodyHeightfields(world, body);
assert.deepEqual(remaining, [other]);
assert.equal(remaining.length, 1);
console.log(remaining.length);
```
**Out[3]=**
```text
1
```

### Possible Issues

Pass a live handle only once.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
removeHeightfield(world, field);
assert.throws(() => removeHeightfield(world, field), RangeError);
console.log('stale handle rejected');
```
**Out[4]=**
```text
stale handle rejected
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`hasHeightfield`](hasHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L621`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/heightfields.ts#L621)

<!-- END GENERATED -->
