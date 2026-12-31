[PhysJS Reference](../../index.md) / [World](index.md) / getChainSegments

# getChainSegments

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:93`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L93)

**Usage**

```ts
getChainSegments(world, handle)
```

`getChainSegments(world, handle)` lists the collider handles of a live chain in segment order.

## Import

```ts
import { getChainSegments } from '@danielsimonjr/physjs';
```

## Details

- The list follows body-local vertex order: `handles[i]` is the edge leaving vertex i. An open chain of n vertices lists n − 1 handles; a `closed: true` loop lists n, one per vertex.
- The list is a fresh array copy on every call, so an in-place edit of the result does not touch the chain record; the record copy still lives inside `getChain`.
- Segment colliders are ordinary `segment2d` colliders: read one with `getCollider` for its full record, and `parentChain` on every listed handle resolves to the owning chain handle.
- The list stays current across edits. `setChainVertices` maps handles and collider settings to segment indices, so extra segments inherit the final segment's settings; `spliceChainVertices` keeps the surviving start vertex's outgoing segment handle, reuses deleted slots and gives inserted segments fresh handles in insertion order.
- After `removeChain`, or after removal of the owner body, every listed collider handle is gone and `getCollider` answers `undefined`; the chain handle itself then goes stale.
- A stale, removed, unknown or foreign-world chain handle throws `RangeError` (`chain handle N is not live in this world`). Chains exist only in a `dims: 2` world.
- Read the record with `getChain` (topology, body, vertices and the same handles), list chains with `getBodyChains` / `hasChain`, resolve the owner of any one segment with `getParentChain`, and patch segment coefficients through the handles with `setChainMaterial` / `getChainMaterial`.

### TypeScript signatures

```ts
function getChainSegments(world: World, handle: ChainHandle): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, createWorld, getChain, getChainMaterial, getChainSegments, getCollider, getParentChain, removeChain, spliceChainVertices } from '@danielsimonjr/physjs';
```

### Basic Examples

A three-vertex open chain lists two segment handles in vertex order, each still owned by the chain, and each call returns an independent copy.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
console.log(JSON.stringify(segments), segments.length, getParentChain(world, segments[0]) === chain);
const copy = getChainSegments(world, chain);
copy.length = 0;
console.log(JSON.stringify(getChainSegments(world, chain)), JSON.stringify(getChain(world, chain).handles));
```
**Out[1]=**
```text
[1,2] 2 true
[1,2] [1,2]
```

The count follows the topology: an open chain of 3 vertices has 2 segments, a closed loop of 4 vertices has 4, one per vertex.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const open = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const loop = addChain(world, frame, [[0, 0], [2, 0], [2, 2], [0, 2]], { closed: true });
console.log(getChainSegments(world, open).length, getChainSegments(world, loop).length);
console.log(JSON.stringify(getChainSegments(world, loop)));
```
**Out[2]=**
```text
2 4
[3,4,5,6]
```

### Scope

The list reflects the live chain: a splice keeps the surviving start vertex's outgoing segment handle, gives inserted segments fresh handles in insertion order and keeps the final edge's handle.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const [first, last] = getChainSegments(world, chain);
spliceChainVertices(world, chain, 1, 0, [[1, -1], [-1, -2]]);
const segments = getChainSegments(world, chain);
console.log(JSON.stringify(segments), segments[0] === first, segments[3] === last);
```
**Out[3]=**
```text
[1,3,4,2] true true
```

### Properties and Relations

The handles match `getChain().handles`, which also carries the topology and vertices, and every listed handle answers `getChainMaterial` at its own segment index.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]], { materials: [{ friction: 0.2 }, { friction: 0.7 }] });
const segments = getChainSegments(world, chain);
console.log(JSON.stringify(segments), getChainSegments(world, chain) === getChain(world, chain).handles);
for (const [i, s] of segments.entries()) console.log(s, getChainMaterial(world, chain, i).friction);
```
**Out[4]=**
```text
[1,2] false
1 0.2
2 0.7
```

### Possible Issues

After removeChain every listed collider handle is removed from the world and the chain handle itself goes stale.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
removeChain(world, chain);
console.log(getCollider(world, segments[0]), getCollider(world, segments[1]));
try {
  getChainSegments(world, chain);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[5]=**
```text
undefined undefined
RangeError: chain handle 1 is not live in this world
```

Only handles live in the given world answer: a chain handle from another world, and any unknown handle number, throw the same way.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const other = createWorld({ dims: 3 });
try {
  getChainSegments(other, chain);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  getChainSegments(world, 42);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[6]=**
```text
RangeError: chain handle 1 is not live in this world
RangeError: chain handle 42 is not live in this world
```

## See Also

See [`getChain`](getChain.md) for the full record copy with topology and vertices, [`getBodyChains`](getBodyChains.md) and [`getParentChain`](getParentChain.md) for ownership lookups, [`setChainVertices`](setChainVertices.md) and [`spliceChainVertices`](spliceChainVertices.md) for the edits that renumber the list, and [`removeChain`](removeChain.md) for the removal that makes these handles stale.

[`addChain`](addChain.md) · [`getChain`](getChain.md) · [`getBodyChains`](getBodyChains.md) · [`getParentChain`](getParentChain.md) · [`setChainVertices`](setChainVertices.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`getChainMaterial`](getChainMaterial.md) · [`removeChain`](removeChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L93`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L93)

<!-- END GENERATED -->
