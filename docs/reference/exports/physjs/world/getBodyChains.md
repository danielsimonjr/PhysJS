[PhysJS Reference](../../index.md) / [World](index.md) / getBodyChains

# getBodyChains

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/chains.ts#L104)

**Usage**

```ts
getBodyChains(world, body)
```

`getBodyChains(world, body)` returns a new array with the handles of the chains that are attached to `body`, in creation order.

## Import

```ts
import { getBodyChains } from '@danielsimonjr/physjs';
```

## Details

- A body without a chain gives an empty array.
- The list has chain handles, not collider handles. Use `getChainSegments` for the colliders of each chain.
- The array is a copy. A later change of the chains does not change it.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodyChains(world: World, body: BodyHandle): ChainHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, addColliders, chain2d, createWorld, getBodyChains, getChainSegments } from '@danielsimonjr/physjs';
```

### Basic Examples

A body with 2 chains.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const second = addChain(world, ground, [[9, 0], [8, 0]]);
const chains = getBodyChains(world, ground);
assert.deepEqual(chains, [chain, second]);
assert.deepEqual(chains, [1, 2]);
console.log(chains);
```
**Out[1]=**
```text
[1,2]
```

### Scope

A body without a chain gives an empty array.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const other = addBody(world, { type: 'static' });
const chains = getBodyChains(world, other);
assert.deepEqual(chains, []);
console.log(chains.length === 0);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Count all segments of a body: 3 + 1 = 4.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
addChain(world, ground, [[9, 0], [8, 0]]);
const counts = getBodyChains(world, ground).map((h) => getChainSegments(world, h).length);
const count = counts[0] + counts[1];
assert.deepEqual(counts, [3, 1]);
assert.equal(count, 4);
console.log(count);
```
**Out[3]=**
```text
4
```

### Possible Issues

A `segment2d` collider that is not part of a chain is not in the list.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
addColliders(world, body, chain2d([[1, 0], [0, 0]]));
const chains = getBodyChains(world, body);
assert.deepEqual(chains, []);
console.log(chains.length === 0);
```
**Out[4]=**
```text
true
```

A body handle carries no world identity. The handle from world `a` gives the 1 chain of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const other = addBody(b, { type: 'static' });
addChain(b, other, [[1, 0], [0, 0]]);
const counts = [getBodyChains(a, fromA).length, getBodyChains(b, fromA).length];
assert.deepEqual(counts, [0, 1]);
console.log(counts);
```
**Out[5]=**
```text
[0,1]
```

## See Also

See [`addChain`](addChain.md), [`getChain`](getChain.md), [`getChainSegments`](getChainSegments.md), and [`getBodyVoxelGrids`](getBodyVoxelGrids.md) for voxel grids.

[`addChain`](addChain.md) · [`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/chains.ts#L104)

<!-- END GENERATED -->
