[PhysJS Reference](../../index.md) / [World](index.md) / getChainSegments

# getChainSegments

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/chains.ts#L99)

**Usage**

```ts
getChainSegments(world, handle)
```

`getChainSegments(world, handle)` returns a new array with the collider handles of the segments of a chain, in vertex order.

## Import

```ts
import { getChainSegments } from '@danielsimonjr/physjs';
```

## Details

- Segment `i` starts at vertex `i`. An open chain has one segment less than it has vertices. A closed chain has the same number.
- The handles work with the collider functions that read a collider or change its settings, for example `getCollider` and `setCollisionGroups`.
- A segment cannot be removed or reshaped alone. `removeCollider` and `setColliderShape` throw a `RangeError` for it.
- An edit of the vertices can add and remove handles. Read the list again after an edit.
- A chain handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live chain of `world`; the call then uses that chain and does not throw. A handle that names no live chain throws a `RangeError`.

### TypeScript signatures

```ts
function getChainSegments(world: World, handle: ChainHandle): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, createWorld, getChainSegments, getCollider, getParentChain, removeCollider, setSensor } from '@danielsimonjr/physjs';
```

### Basic Examples

A chain of 4 vertices has 3 segments.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
assert.equal(segments.length, 3);
assert.deepEqual(segments, [1, 2, 3]);
console.log(segments);
```
**Out[1]=**
```text
[1,2,3]
```

### Scope

Make the last segment a sensor.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const last = getChainSegments(world, chain).at(-1);
setSensor(world, last, true);
const { sensor } = getCollider(world, last);
assert.equal(sensor, true);
console.log(sensor);
```
**Out[2]=**
```text
true
```

### Properties and Relations

`getParentChain` is the opposite. Each of the 3 segments gives the chain.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const parents = getChainSegments(world, chain).map((h) => getParentChain(world, h));
assert.deepEqual(parents, [chain, chain, chain]);
console.log(parents.length, parents.every((p) => p === chain));
```
**Out[3]=**
```text
3 true
```

### Possible Issues

A segment cannot be removed alone.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
let message = '';
try {
  removeCollider(world, getChainSegments(world, chain)[0]);
} catch (error) {
  message = error.message;
}
assert.equal(message, 'remove the parent chain instead of its segment');
console.log(message);
```
**Out[4]=**
```text
remove the parent chain instead of its segment
```

A chain handle carries no world identity. The handle from world `a` gives the 2 segments of the unrelated chain of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
const counts = [getChainSegments(a, ha).length, getChainSegments(b, ha).length];
assert.deepEqual(counts, [1, 2]);
console.log(counts);
```
**Out[5]=**
```text
[1,2]
```

## See Also

See [`getParentChain`](getParentChain.md), [`getChain`](getChain.md) for the vertices, [`setChainMaterial`](setChainMaterial.md) for the material of a segment, and [`addChain`](addChain.md).

[`getParentChain`](getParentChain.md) · [`getChain`](getChain.md) · [`setChainMaterial`](setChainMaterial.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/chains.ts#L99)

<!-- END GENERATED -->
