[PhysJS Reference](../../index.md) / [World](index.md) / setHeightfieldMaterial

# setHeightfieldMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:480`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/heightfields.ts#L480)

**Usage**

```ts
setHeightfieldMaterial(world, handle, material, cell)
```

Update surface material coefficients for one heightfield cell or the entire heightfield.

## Import

```ts
import { setHeightfieldMaterial } from '@danielsimonjr/physjs';
```

## Details

- Omit `cell` to patch the surface material for the whole heightfield. The patch updates the stored settings and existing collider parts.
- A planar cell address is a column index. A spatial cell address is a `[row, col]` pair.
- Material changes persist when a later edit rebuilds heightfield cell geometry.

### TypeScript signatures

```ts
function setHeightfieldMaterial(world: World, handle: HeightfieldHandle, material: TerrainMaterial, cell?: number | readonly [number, number]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { setHeightfieldMaterial, createWorld, addBody, addHeightfield, getCollider, getHeightfieldColliders, setHeightfieldHeights } from '@danielsimonjr/physjs';
```

### Basic Examples

Set friction for every collider in a planar heightfield.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
setHeightfieldMaterial(world, field, { friction: 0.25 });
const friction = getHeightfieldColliders(world, field).map((part) => getCollider(world, part)?.friction);
assert.deepEqual(friction, [0.25, 0.25]);
console.log(JSON.stringify(friction));
```
**Out[1]=**
```text
[0.25,0.25]
```

### Scope

Set the friction for both triangles in one spatial cell.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [[0, 0], [0, 0]]);
setHeightfieldMaterial(world, field, { friction: 0.75 }, [0, 0]);
const friction = getHeightfieldColliders(world, field).map((part) => getCollider(world, part)?.friction);
assert.deepEqual(friction, [0.75, 0.75]);
console.log(JSON.stringify(friction));
```
**Out[2]=**
```text
[0.75,0.75]
```

### Properties and Relations

Check that a material change survives a height edit.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
setHeightfieldMaterial(world, field, { friction: 0.75 }, 0);
setHeightfieldHeights(world, field, [0, 2, 0]);
const [part] = getHeightfieldColliders(world, field);
const friction = getCollider(world, part)?.friction;
assert.equal(friction, 0.75);
console.log(friction);
```
**Out[3]=**
```text
0.75
```

### Possible Issues

A cell index must be inside the heightfield.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const field = addHeightfield(world, body, [0, 1, 0]);
assert.throws(() => setHeightfieldMaterial(world, field, { friction: 0.5 }, 2), RangeError);
const parts = getHeightfieldColliders(world, field);
assert.equal(parts.length, 2);
console.log(parts.length);
```
**Out[4]=**
```text
2
```

## See Also

[`getCollider`](getCollider.md) · [`setHeightfieldHoles`](setHeightfieldHoles.md) · [`setHeightfieldHeights`](setHeightfieldHeights.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L480`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/heightfields.ts#L480)

<!-- END GENERATED -->
