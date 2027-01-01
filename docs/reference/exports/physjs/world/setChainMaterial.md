[PhysJS Reference](../../index.md) / [World](index.md) / setChainMaterial

# setChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:344`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/chains.ts#L344)

**Usage**

```ts
setChainMaterial(world, handle, material, index?)
```

`setChainMaterial(world, handle, material, index?)` changes material values of one segment of a chain, or of all segments when `index` is omitted.

## Import

```ts
import { setChainMaterial } from '@danielsimonjr/physjs';
```

## Details

- `material` can have `friction`, `restitution`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `userMaterialId`, and the smooth-contact (SMC) values `youngModulus` (Pa), `poissonRatio` and `adhesion`. A field that you omit keeps its value.
- `friction`, `adhesion` and the rolling values must be finite and not negative. `restitution` must be from 0 to 1. `youngModulus` must be more than 0 and can be `Infinity`. `poissonRatio` must be at least 0 and less than 0.5. Another number throws a `RangeError`. A value of these fields that is not a number throws a `TypeError`. An unknown field also throws a `TypeError`.
- `userMaterialId` must be a non-negative safe integer. The value 0 clears the material ID. A value that is not a non-negative safe integer, also an explicit `undefined`, throws a `RangeError`.
- The material is checked before a segment changes, so an error leaves the chain unchanged.
- An index outside the range throws a `RangeError`.
- Bodies in contact with a changed solid segment wake.
- A chain handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live chain of `world`; the call then uses that chain and does not throw. A handle that names no live chain throws a `RangeError`.

### TypeScript signatures

```ts
function setChainMaterial(world: World, handle: ChainHandle, material: ChainMaterial, index?: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, createWorld, getChainMaterial, setChainMaterial } from '@danielsimonjr/physjs';
```

### Basic Examples

Set the friction of all 3 segments to 0.8.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
setChainMaterial(world, chain, { friction: 0.8 });
const values = [0, 1, 2].map((i) => getChainMaterial(world, chain, i).friction);
assert.deepEqual(values, [0.8, 0.8, 0.8]);
console.log(values);
```
**Out[1]=**
```text
[0.8,0.8,0.8]
```

### Scope

Change only segment 1.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
setChainMaterial(world, chain, { friction: 0 }, 1);
const values = [0, 1, 2].map((i) => getChainMaterial(world, chain, i).friction);
assert.deepEqual(values, [0.5, 0, 0.5]);
console.log(values);
```
**Out[2]=**
```text
[0.5,0,0.5]
```

The chain starts with the material ID 7. Set the ID 42 on segment 0 and clear the ID of segment 1. Segment 2 keeps the ID 7.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]], { userMaterialId: 7 });
setChainMaterial(world, chain, { userMaterialId: 42 }, 0);
setChainMaterial(world, chain, { userMaterialId: 0 }, 1);
const ids = [0, 1, 2].map((i) => getChainMaterial(world, chain, i).userMaterialId ?? 0);
assert.deepEqual(ids, [42, 0, 7]);
console.log(ids);
```
**Out[3]=**
```text
[42,0,7]
```

### Properties and Relations

The call is a patch. The friction stays 0.8 when only the restitution changes.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
setChainMaterial(world, chain, { friction: 0.8 });
setChainMaterial(world, chain, { restitution: 0.5 });
const { friction, restitution } = getChainMaterial(world, chain, 0);
assert.deepEqual([friction, restitution], [0.8, 0.5]);
console.log([friction, restitution]);
```
**Out[4]=**
```text
[0.8,0.5]
```

### Possible Issues

A restitution above 1 throws.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
let message = '';
try {
  setChainMaterial(world, chain, { restitution: 2 });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: restitution must be a number from 0 to 1; got 2');
console.log(message);
```
**Out[5]=**
```text
RangeError: restitution must be a number from 0 to 1; got 2
```

A material ID of -1 throws. The friction in the same patch is not applied and stays 0.5.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const chain = addChain(world, addBody(world, { type: 'static' }), [[2, 0], [0, 0]]);
let message = '';
try {
  setChainMaterial(world, chain, { friction: 0.1, userMaterialId: -1 });
} catch (error) {
  message = error.name + ': ' + error.message;
}
const { friction } = getChainMaterial(world, chain, 0);
assert.equal(message, 'RangeError: userMaterialId must be a non-negative safe integer');
assert.equal(friction, 0.5);
console.log(message, friction);
```
**Out[6]=**
```text
RangeError: userMaterialId must be a non-negative safe integer 0.5
```

A chain handle carries no world identity. The handle from world `a` changes the unrelated chain of world `b`. The frictions are 0.5 and 0.9.

**In[7]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
setChainMaterial(b, ha, { friction: 0.9 });
const values = [getChainMaterial(a, ha, 0).friction, getChainMaterial(b, hb, 0).friction];
assert.deepEqual(values, [0.5, 0.9]);
console.log(values);
```
**Out[7]=**
```text
[0.5,0.9]
```

## See Also

See [`getChainMaterial`](getChainMaterial.md) to read the values, [`setColliderMaterial`](setColliderMaterial.md) for one collider, and [`addChain`](addChain.md) for the `materials` option.

[`getChainMaterial`](getChainMaterial.md) · [`setColliderMaterial`](setColliderMaterial.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L344`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/chains.ts#L344)

<!-- END GENERATED -->
