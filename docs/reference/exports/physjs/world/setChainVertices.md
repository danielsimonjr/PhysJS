[PhysJS Reference](../../index.md) / [World](index.md) / setChainVertices

# setChainVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:230`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/chains.ts#L230)

**Usage**

```ts
setChainVertices(world, handle, vertices, topology)
```

Replace the body-local vertices of a live chain and update its segment colliders.

## Import

```ts
import { setChainVertices } from '@danielsimonjr/physjs';
```

## Details

- The function updates the chain on the same body. Omit topology options to retain the current open or closed setting.
- Segment collider handles and settings follow the segment index. New segments inherit the last segment's settings.
- Use `getChainSegments` to read the live collider handles after an edit.

### TypeScript signatures

```ts
function setChainVertices(world: World, handle: ChainHandle, vertices: readonly NumericInput[], topology?: ChainTopology): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { setChainVertices, createWorld, addBody, addChain, getChain, getChainSegments, removeChain } from '@danielsimonjr/physjs';
```

### Basic Examples

Raise one vertex while keeping the same number of segments.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0], [1, 0], [2, 0], [3, 0]];
const chain = addChain(world, body, vertices);
setChainVertices(world, chain, [[0, 0], [1, 1], [2, 0], [3, 0]]);
const record = getChain(world, chain);
assert.ok(record);
assert.deepEqual(record.vertices[1], [1, 1]);
const parts = getChainSegments(world, chain);
assert.equal(parts.length, 3);
console.log(JSON.stringify(record.vertices[1]), parts.length);
```
**Out[1]=**
```text
[1,1] 3
```

### Scope

Append a vertex to increase the segment count.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0], [1, 0], [2, 0], [3, 0]];
const chain = addChain(world, body, vertices);
setChainVertices(world, chain, [...vertices, [4, 0]]);
const parts = getChainSegments(world, chain);
assert.equal(parts.length, 4);
console.log(parts.length);
```
**Out[2]=**
```text
4
```

### Properties and Relations

Compare segment handles before and after a same-size edit.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0], [1, 0], [2, 0], [3, 0]];
const chain = addChain(world, body, vertices);
const before = getChainSegments(world, chain);
setChainVertices(world, chain, [[0, 0], [1, 1], [2, 0], [3, 0]]);
const after = getChainSegments(world, chain);
assert.deepEqual(after, before);
assert.equal(after.length, 3);
console.log(after.length);
```
**Out[3]=**
```text
3
```

### Possible Issues

The chain handle must remain live.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0], [1, 0], [2, 0], [3, 0]];
const chain = addChain(world, body, vertices);
removeChain(world, chain);
assert.throws(() => setChainVertices(world, chain, vertices), RangeError);
console.log('removed chain rejected');
```
**Out[4]=**
```text
removed chain rejected
```

## See Also

[`addChain`](addChain.md) · [`getChainSegments`](getChainSegments.md) · [`spliceChainVertices`](spliceChainVertices.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L230`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/chains.ts#L230)

<!-- END GENERATED -->
