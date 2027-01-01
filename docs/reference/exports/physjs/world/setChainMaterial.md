[PhysJS Reference](../../index.md) / [World](index.md) / setChainMaterial

# setChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:300`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/chains.ts#L300)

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

- `material` can have `friction`, `restitution`, `rollingResistance`, `rollingFriction` and `spinningFriction`. A field that you omit keeps its value.
- `friction` and the rolling values must be finite and not negative. `restitution` must be from 0 to 1. Another number throws a `RangeError`. A value that is not a number, or an unknown field, throws a `TypeError`.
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

### Properties and Relations

The call is a patch. The friction stays 0.8 when only the restitution changes.

**In[3]:=**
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
**Out[3]=**
```text
[0.8,0.5]
```

### Possible Issues

A restitution above 1 throws.

**In[4]:=**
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
**Out[4]=**
```text
RangeError: restitution must be a number from 0 to 1; got 2
```

A chain handle carries no world identity. The handle from world `a` changes the unrelated chain of world `b`. The frictions are 0.5 and 0.9.

**In[5]:=**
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
**Out[5]=**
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
- Source [`functions/src/world/chains.ts#L300`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/chains.ts#L300)

<!-- END GENERATED -->
