[PhysJS Reference](../../index.md) / [World](index.md) / getChain

# getChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/chains.ts#L83)

**Usage**

```ts
getChain(world, handle)
```

`getChain(world, handle)` returns a copy of the topology of a chain, or `undefined` when `handle` names no live chain of `world`.

## Import

```ts
import { getChain } from '@danielsimonjr/physjs';
```

## Details

- The record has `body`, `closed`, `vertices`, `handles` and, when they were set, `cornerPolicy`, `ghostBefore` and `ghostAfter`.
- `vertices` are the `[x, y]` points in body coordinates, in metres. `handles` are the collider handles of the segments; segment `i` starts at vertex `i`.
- The copy does not change when the chain changes, and a write to the copy does not change the world.
- The function does not throw for a handle that is not live.
- A chain handle holds no world identity. A handle from another world can return an unrelated chain.

### TypeScript signatures

```ts
function getChain(world: World, handle: ChainHandle): ChainRecord | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, createWorld, getChain, getChainSegments } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the vertices of an open chain with 2 vertices.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const chain = addChain(world, addBody(world, { type: 'static' }), [[3, 0], [0, 0]]);
const { closed, vertices } = getChain(world, chain);
assert.equal(closed, false);
assert.deepEqual(vertices, [[3, 0], [0, 0]]);
console.log(closed, vertices);
```
**Out[1]=**
```text
false [[3,0],[0,0]]
```

### Scope

The record of a chain with an end neighbour also has `ghostAfter`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const chain = addChain(world, addBody(world, { type: 'static' }), [[3, 0], [0, 0]], { ghostAfter: [-1, 1] });
const { ghostAfter } = getChain(world, chain);
assert.deepEqual(ghostAfter, [-1, 1]);
console.log(ghostAfter);
```
**Out[2]=**
```text
[-1,1]
```

### Properties and Relations

`handles` is equal to the result of `getChainSegments`. The chain has 3 segments.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const { handles } = getChain(world, chain);
assert.deepEqual(handles, getChainSegments(world, chain));
assert.equal(handles.length, 3);
console.log(handles.length);
```
**Out[3]=**
```text
3
```

### Possible Issues

The result is a copy. A write to it does not move the first vertex, which stays `[4, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
getChain(world, chain).vertices[0][0] = 99;
const [first] = getChain(world, chain).vertices;
assert.deepEqual(first, [4, 0]);
console.log(first);
```
**Out[4]=**
```text
[4,0]
```

A chain handle carries no world identity. The handle from world `a` returns the unrelated chain of world `b`, which has 3 vertices.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
assert.equal(ha, hb);
const counts = [getChain(a, ha).vertices.length, getChain(b, ha).vertices.length];
assert.deepEqual(counts, [2, 3]);
console.log(counts);
```
**Out[5]=**
```text
[2,3]
```

## See Also

See [`hasChain`](hasChain.md) to test a handle, [`getChainSegments`](getChainSegments.md) for the colliders, [`getBodyChains`](getBodyChains.md), and [`setChainVertices`](setChainVertices.md).

[`hasChain`](hasChain.md) · [`getChainSegments`](getChainSegments.md) · [`getBodyChains`](getBodyChains.md) · [`setChainVertices`](setChainVertices.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/chains.ts#L83)

<!-- END GENERATED -->
