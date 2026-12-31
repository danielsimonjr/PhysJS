[PhysJS Reference](../../index.md) / [World](index.md) / getParentChain

# getParentChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L88)

**Usage**

```ts
getParentChain(world, segment)
```

`getParentChain(world, segment)` returns the handle of the chain that owns the segment collider, or `undefined` when the collider is not live in the world or belongs to no chain.

## Import

```ts
import { getParentChain } from '@danielsimonjr/physjs';
```

## Details

- Ownership is stored per segment collider: the record returned by `getCollider` carries `parentChain`, set to the owning `ChainHandle` when `addChain` (or an edit through `setChainVertices` / `spliceChainVertices`) commits its segments.
- The result is `undefined` in four cases: the handle is not live in this world (a stale handle after `removeChain`, a removed standalone collider, or a foreign world), the handle is not a collider handle at all, or the collider is a standalone collider added with `addCollider` that belongs to no chain.
- The lookup is plain map access and validates nothing: any numeric or non-numeric handle yields `undefined` instead of throwing. Use `getChainSegments` or `getChain` when a missing owner must raise an error.
- A surviving segment keeps its owner under any number of topology edits; `spliceChainVertices` clears the owner of each deleted segment handle, so a handle read after a splice correctly reports `undefined`.
- Chain segments cannot be detached individually: `removeCollider` refuses a segment with a `parentChain`, and ownership clears only through `removeChain` (all segments at once).
- Pairs with the inverse lookups: `getChainSegments(handle)` lists the handles of an owner, `getBodyChains(body)` lists the chains of a body, and `getCollider(segment)` returns the full segment record including material and corner state.

### TypeScript signatures

```ts
function getParentChain(world: World, segment: ColliderHandle): ChainHandle | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, addCollider, createWorld, getChain, getChainSegments, getCollider, getParentChain, raycast, removeChain, spliceChainVertices } from '@danielsimonjr/physjs';
```

### Basic Examples

Every segment of an attached chain resolves to the chain handle that produced it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
console.log(chain, JSON.stringify(segments));
console.log(JSON.stringify(segments.map((h) => getParentChain(world, h) === chain)));
```
**Out[1]=**
```text
1 [1,2]
[true,true]
```

A standalone collider added beside the chain has no owner, while its chain neighbours do.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const loose = addCollider(world, frame, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const segment = getChainSegments(world, chain)[0];
console.log(getParentChain(world, loose), getParentChain(world, segment));
```
**Out[2]=**
```text
undefined 1
```

### Scope

The owner lives on the segment record; `getCollider` shows `parentChain` is absent on a standalone collider and set on a chain segment.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', position: [0, 1] });
const chain = addChain(world, body, [[4, 0], [0, 0], [-4, 0]]);
const loose = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const segment = getChainSegments(world, chain)[0];
console.log(getCollider(world, loose).parentChain, getCollider(world, segment).parentChain);
```
**Out[3]=**
```text
undefined 1
```

A spliced-out segment loses its owner while the chain keeps the surviving handle.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
spliceChainVertices(world, chain, 1, 1);
console.log(getParentChain(world, segments[1]), JSON.stringify(getChainSegments(world, chain)));
```
**Out[4]=**
```text
undefined [1]
```

### Properties and Relations

The read-side round trip: a query returns a segment handle, `getParentChain` names its owner, and the owner's segment list contains the handle.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const hit = raycast(world, [1, 2], [0, -1]);
const owner = getParentChain(world, hit.collider);
console.log(owner === chain, getChainSegments(world, owner).includes(hit.collider));
```
**Out[5]=**
```text
true true
```

Detaching the chain clears the owner of every one of its segments at once; the stale handles still read as `undefined`.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
removeChain(world, chain);
console.log(getChain(world, chain));
console.log(JSON.stringify(segments.map((h) => getParentChain(world, h) === undefined)));
```
**Out[6]=**
```text
undefined
[true,true]
```

### Possible Issues

The lookup never throws: stale, foreign and impossible handles all read `undefined`, which a caller must not mistake for an ownerless collider.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segment = getChainSegments(world, chain)[0];
removeChain(world, chain);
console.log(getParentChain(world, segment), getParentChain(world, 99), getParentChain(world, -1));
```
**Out[7]=**
```text
undefined undefined undefined
```

Handles are world-scoped: the same numeric value exists in two worlds, and each world answers only for its own colliders.

**In[8]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const frame = addBody(b, { type: 'static' });
const chain = addChain(b, frame, [[2, 0], [0, 0], [-2, 0]]);
const segment = getChainSegments(b, chain)[0];
console.log(getParentChain(a, segment), getParentChain(b, segment));
```
**Out[8]=**
```text
undefined 1
```

## See Also

See [`addChain`](addChain.md) to attach chains, [`getChainSegments`](getChainSegments.md) and [`getBodyChains`](getBodyChains.md) for the inverse lookups, [`getChain`](getChain.md) for the owned record, [`spliceChainVertices`](spliceChainVertices.md) for edits that retire segment handles, and [`removeChain`](removeChain.md) to detach every segment at once.

[`addChain`](addChain.md) · [`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`getBodyChains`](getBodyChains.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`removeChain`](removeChain.md) · [`chain2d`](../collision/chain2d.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L88)

<!-- END GENERATED -->
