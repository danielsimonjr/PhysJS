[PhysJS Reference](../../index.md) / [World](index.md) / spliceChainVertices

# spliceChainVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:262`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/chains.ts#L262)

**Usage**

```ts
spliceChainVertices(world, handle, start, deleteCount, inserted?)
```

`spliceChainVertices(world, handle, start, deleteCount, inserted?)` removes `deleteCount` vertices of a chain from index `start` and inserts the vertices of the array `inserted` there.

## Import

```ts
import { spliceChainVertices } from '@danielsimonjr/physjs';
```

## Details

- The inserted points are `[x, y]` in body coordinates, in metres.
- A vertex that stays keeps the collider handle of the segment that starts at it. An inserted vertex uses the handle of a removed vertex when one is available.
- A new segment gets the material and the interaction settings of the segment before it. At index 0 it gets the settings of the first segment.
- The closed flag, the corner policy and the end neighbours stay.
- Segments that do not change keep their contact data, and bodies that rest on them do not wake for that reason.
- The new chain must be valid, as in `addChain`. If it is not valid, the call throws and the chain does not change.
- A negative index, a value that is not an integer, or a range past the last vertex throws a `RangeError`. This is different from `Array.prototype.splice`, which counts a negative index from the end and limits the range.
- A chain handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live chain of `world`; the call then uses that chain and does not throw. A handle that names no live chain throws a `RangeError`.

### TypeScript signatures

```ts
function spliceChainVertices(world: World, handle: ChainHandle, start: number, deleteCount: number, inserted?: readonly NumericInput[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, createWorld, getChain, getChainMaterial, getChainSegments, setChainMaterial, spliceChainVertices } from '@danielsimonjr/physjs';
```

### Basic Examples

Insert the vertex `[1, 1]` before index 2. The chain then has 5 vertices.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
spliceChainVertices(world, chain, 2, 0, [[1, 1]]);
const { vertices } = getChain(world, chain);
assert.deepEqual(vertices, [[4, 0], [2, 0], [1, 1], [0, 0], [-2, 0]]);
console.log(vertices);
```
**Out[1]=**
```text
[[4,0],[2,0],[1,1],[0,0],[-2,0]]
```

### Scope

Delete the last vertex. 3 vertices remain.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
spliceChainVertices(world, chain, 3, 1);
const { vertices } = getChain(world, chain);
assert.deepEqual(vertices, [[4, 0], [2, 0], [0, 0]]);
console.log(vertices);
```
**Out[2]=**
```text
[[4,0],[2,0],[0,0]]
```

### Properties and Relations

The replacement of a vertex keeps all segment handles.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const before = getChainSegments(world, chain);
spliceChainVertices(world, chain, 1, 1, [[2, 0.5]]);
const after = getChainSegments(world, chain);
assert.deepEqual(after, before);
assert.deepEqual(after, [1, 2, 3]);
console.log(after);
```
**Out[3]=**
```text
[1,2,3]
```

A new segment gets the friction of the segment before it: 0.9.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
setChainMaterial(world, chain, { friction: 0.9 }, 1);
spliceChainVertices(world, chain, 2, 0, [[1, 1]]);
const { friction } = getChainMaterial(world, chain, 2);
assert.equal(friction, 0.9);
console.log(friction);
```
**Out[4]=**
```text
0.9
```

### Possible Issues

A negative index throws. The chain keeps its 4 vertices.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
let message = '';
try {
  spliceChainVertices(world, chain, -1, 1);
} catch (error) {
  message = error.message;
}
const count = getChain(world, chain).vertices.length;
assert.equal(message, 'invalid chain splice range');
assert.equal(count, 4);
console.log(message, count);
```
**Out[5]=**
```text
invalid chain splice range 4
```

A chain handle carries no world identity. The handle from world `a` edits the unrelated chain of world `b`. The vertex counts are 2 and 4.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
spliceChainVertices(b, ha, 0, 0, [[5, 0]]);
const counts = [getChain(a, ha).vertices.length, getChain(b, hb).vertices.length];
assert.deepEqual(counts, [2, 4]);
console.log(counts);
```
**Out[6]=**
```text
[2,4]
```

## See Also

See [`setChainVertices`](setChainVertices.md) to replace all vertices, [`getChain`](getChain.md), [`getChainSegments`](getChainSegments.md), and [`addChain`](addChain.md).

[`setChainVertices`](setChainVertices.md) · [`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L262`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/chains.ts#L262)

<!-- END GENERATED -->
