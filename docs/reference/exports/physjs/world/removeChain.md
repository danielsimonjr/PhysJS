[PhysJS Reference](../../index.md) / [World](index.md) / removeChain

# removeChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:357`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/chains.ts#L357)

**Usage**

```ts
removeChain(world, handle)
```

`removeChain(world, handle)` removes a chain and all its segment colliders from its body.

## Import

```ts
import { removeChain } from '@danielsimonjr/physjs';
```

## Details

- Other chains and colliders of the body stay.
- The chain handle and the segment handles are no longer live.
- Bodies in contact with a solid segment wake. A pair that had a `contactBegin` event gets its `contactEnd` event from the next `step`.
- The mass of the body does not change, because a chain has no mass.
- A chain handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live chain of `world`; the call then uses that chain and does not throw. A handle that names no live chain throws `RangeError: chain handle <h> is not live in this world`.

### TypeScript signatures

```ts
function removeChain(world: World, handle: ChainHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, createWorld, getBodyChains, hasChain, removeChain } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove a chain with 3 segments. The number of colliders changes from 3 to 0.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const before = world.colliders.byHandle.size;
removeChain(world, chain);
const after = world.colliders.byHandle.size;
assert.deepEqual([before, after], [3, 0]);
console.log([before, after]);
```
**Out[1]=**
```text
[3,0]
```

### Scope

The other chain of the body stays.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const second = addChain(world, ground, [[9, 0], [8, 0]]);
removeChain(world, chain);
const chains = getBodyChains(world, ground);
assert.deepEqual(chains, [second]);
assert.equal(chains.length, 1);
console.log(chains.length);
```
**Out[2]=**
```text
1
```

### Properties and Relations

`hasChain` gives `false` after the call.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
removeChain(world, chain);
const live = hasChain(world, chain);
assert.equal(live, false);
console.log(live);
```
**Out[3]=**
```text
false
```

### Possible Issues

A second call with the same handle throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
removeChain(world, chain);
let message = '';
try {
  removeChain(world, chain);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: chain handle 1 is not live in this world');
console.log(message);
```
**Out[4]=**
```text
RangeError: chain handle 1 is not live in this world
```

A chain handle carries no world identity. The handle from world `a` removes the unrelated chain of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
removeChain(b, ha);
const live = [hasChain(a, ha), hasChain(b, hb)];
assert.deepEqual(live, [true, false]);
console.log(live);
```
**Out[5]=**
```text
[true,false]
```

## See Also

See [`addChain`](addChain.md), [`spliceChainVertices`](spliceChainVertices.md) to remove some vertices, [`hasChain`](hasChain.md), and [`removeBody`](removeBody.md).

[`addChain`](addChain.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`hasChain`](hasChain.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L357`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/chains.ts#L357)

<!-- END GENERATED -->
