[PhysJS Reference](../../index.md) / [World](index.md) / getParentHeightfield

# getParentHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:604`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/heightfields.ts#L604)

**Usage**

```ts
getParentHeightfield(world, collider)
```

Look up the heightfield handle that owns a collider.

## Import

```ts
import { getParentHeightfield } from '@danielsimonjr/physjs';
```

## Details

- The argument is a collider handle. The function reads the collider record's parent heightfield field.
- Use `getHeightfieldColliders` to list the child colliders of a live heightfield.
- An unknown collider has no parent. Removing a heightfield removes its collider parts.

### TypeScript signatures

```ts
function getParentHeightfield(world: World, collider: ColliderHandle): HeightfieldHandle | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getParentHeightfield, createWorld, addBody, addHeightfield, getHeightfieldColliders, removeHeightfield } from '@danielsimonjr/physjs';
```

### Basic Examples

Find the heightfield that owns a planar cell collider.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const [part] = getHeightfieldColliders(world, field);
const parent = getParentHeightfield(world, part);
assert.equal(parent, field);
console.log(parent === field);
```
**Out[1]=**
```text
true
```

### Scope

Both triangle colliders of a spatial cell have the same parent.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0], [0, 0]]);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
assert.ok(parts.every((part) => getParentHeightfield(world, part) === field));
console.log(parts.length);
```
**Out[2]=**
```text
2
```

### Properties and Relations

Distinguish two heightfields attached to the same body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const other = addHeightfield(world, body, [0, 0], { origin: [10, 0] });
const [part] = getHeightfieldColliders(world, field);
const [otherPart] = getHeightfieldColliders(world, other);
assert.notEqual(field, other);
assert.equal(getParentHeightfield(world, part), field);
assert.equal(getParentHeightfield(world, otherPart), other);
console.log('distinct parents');
```
**Out[3]=**
```text
distinct parents
```

### Possible Issues

A collider removed with its heightfield no longer has a parent.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
const [part] = getHeightfieldColliders(world, field);
removeHeightfield(world, field);
const parent = getParentHeightfield(world, part);
assert.equal(parent, undefined);
console.log(String(parent));
```
**Out[4]=**
```text
undefined
```

## See Also

[`getHeightfieldColliders`](getHeightfieldColliders.md) · [`addHeightfield`](addHeightfield.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L604`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/heightfields.ts#L604)

<!-- END GENERATED -->
