[PhysJS Reference](../../index.md) / [World](index.md) / getParentChain

# getParentChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L94)

**Usage**

```ts
getParentChain(world, segment)
```

`getParentChain(world, segment)` returns the handle of the chain that owns the collider `segment`, or `undefined` when no chain owns it.

## Import

```ts
import { getParentChain } from '@danielsimonjr/physjs';
```

## Details

- Use it with the collider handle from a contact, an event or a query to find the chain.
- The result is `undefined` for a normal collider, and for a handle that names no live collider. The function does not throw.
- A `segment2d` collider that was attached with `addCollider` or `chain2d` has no parent chain.
- A collider handle holds no world identity. A handle from another world can name an unrelated collider of `world`.

### TypeScript signatures

```ts
function getParentChain(world: World, segment: ColliderHandle): ChainHandle | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, addCollider, createWorld, getChainSegments, getParentChain, raycast, removeChain } from '@danielsimonjr/physjs';
```

### Basic Examples

The first segment belongs to chain 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const [segment] = getChainSegments(world, chain);
const parent = getParentChain(world, segment);
assert.equal(parent, chain);
assert.equal(parent, 1);
console.log(parent);
```
**Out[1]=**
```text
1
```

### Scope

A normal collider has no parent chain.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const h = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
const parent = getParentChain(world, h);
assert.equal(parent, undefined);
console.log(parent === undefined);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Find the chain that a ray hits. The ray from `[1, 5]` goes down and hits the chain at 5 m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const hit = raycast(world, [1, 5], [0, -1]);
const parent = getParentChain(world, hit.collider);
assert.equal(parent, chain);
assert.ok(Math.abs(hit.distance - 5) < 1e-9);
console.log(parent === chain, hit.distance.toFixed(6));
```
**Out[3]=**
```text
true 5.000000
```

### Possible Issues

A handle that is not live also gives `undefined`. The result does not show if the collider exists.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const [segment] = getChainSegments(world, chain);
removeChain(world, chain);
const parent = getParentChain(world, segment);
assert.equal(parent, undefined);
console.log(parent === undefined);
```
**Out[4]=**
```text
true
```

A collider handle carries no world identity. The segment handle of world `a` gives the parent of the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
const [segment] = getChainSegments(a, ha);
const parent = getParentChain(b, segment);
assert.equal(parent, hb);
console.log(parent === hb);
```
**Out[5]=**
```text
true
```

## See Also

See [`getChainSegments`](getChainSegments.md) for the opposite direction, [`getChain`](getChain.md), and [`getParentVoxelGrid`](getParentVoxelGrid.md) for voxel colliders.

[`getChainSegments`](getChainSegments.md) · [`getChain`](getChain.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/chains.ts#L94)

<!-- END GENERATED -->
