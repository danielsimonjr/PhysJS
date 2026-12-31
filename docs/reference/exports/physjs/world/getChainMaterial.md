[PhysJS Reference](../../index.md) / [World](index.md) / getChainMaterial

# getChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:272`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L272)

**Usage**

```ts
getChainMaterial(world, handle, index)
```

`getChainMaterial(world, handle, index)` returns the five material values of segment `index` of a chain.

## Import

```ts
import { getChainMaterial } from '@danielsimonjr/physjs';
```

## Details

- The result has `friction`, `restitution`, `rollingResistance`, `rollingFriction` and `spinningFriction`. A rolling value that was not set is 0.
- The defaults are a friction of 0.5 and 0 for the other values.
- `index` counts from 0 in vertex order. A value outside the range or a value that is not an integer throws a `RangeError`.
- The result is a new object. It does not include the combination rules.
- A chain handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live chain of `world`; the call then uses that chain and does not throw. A handle that names no live chain throws a `RangeError`.

### TypeScript signatures

```ts
function getChainMaterial(world: World, handle: ChainHandle, index: number): Required<ChainMaterial>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, createWorld, getChainMaterial, getChainSegments, getCollider, setChainMaterial } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the default friction 0.5 and restitution 0.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const { friction, restitution } = getChainMaterial(world, chain, 0);
assert.deepEqual([friction, restitution], [0.5, 0]);
console.log([friction, restitution]);
```
**Out[1]=**
```text
[0.5,0]
```

### Scope

Each segment can have its own patch. The frictions are 0.1, 0.2 and 0.3.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const materials = [{ friction: 0.1 }, { friction: 0.2 }, { friction: 0.3 }];
const chain = addChain(world, addBody(world, { type: 'static' }), [[6, 0], [4, 0], [2, 0], [0, 0]], { materials });
const values = [0, 1, 2].map((i) => getChainMaterial(world, chain, i).friction);
assert.deepEqual(values, [0.1, 0.2, 0.3]);
console.log(values);
```
**Out[2]=**
```text
[0.1,0.2,0.3]
```

### Properties and Relations

The values are the values of the segment collider. The restitution is 0.25 in both.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
setChainMaterial(world, chain, { restitution: 0.25 }, 1);
const segment = getChainSegments(world, chain)[1];
const values = [getChainMaterial(world, chain, 1).restitution, getCollider(world, segment).restitution];
assert.deepEqual(values, [0.25, 0.25]);
console.log(values);
```
**Out[3]=**
```text
[0.25,0.25]
```

### Possible Issues

A chain of 4 vertices has no segment 3.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
let message = '';
try {
  getChainMaterial(world, chain, 3);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: invalid chain segment index');
console.log(message);
```
**Out[4]=**
```text
RangeError: invalid chain segment index
```

A chain handle carries no world identity. The handle from world `a` reads the friction 0.9 of the unrelated chain of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
setChainMaterial(b, hb, { friction: 0.9 });
const { friction } = getChainMaterial(b, ha, 0);
assert.equal(friction, 0.9);
console.log(friction);
```
**Out[5]=**
```text
0.9
```

## See Also

See [`setChainMaterial`](setChainMaterial.md) to change the values, [`getChainSegments`](getChainSegments.md), and [`setMaterialRules`](setMaterialRules.md) for the combination rules.

[`setChainMaterial`](setChainMaterial.md) · [`getChainSegments`](getChainSegments.md) · [`setMaterialRules`](setMaterialRules.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L272`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L272)

<!-- END GENERATED -->
