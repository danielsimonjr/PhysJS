[PhysJS Reference](../../index.md) / [World](index.md) / getChain

# getChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L77)

**Usage**

```ts
getChain(world, handle)
```

`getChain(world, handle)` returns an independent copy of the chain's topology record, or `undefined` when the handle is not live in the world.

## Import

```ts
import { getChain } from '@danielsimonjr/physjs';
```

## Details

- The record carries `body` (the owning body handle), `closed`, optional `cornerPolicy` (stored only when passed, since `'unique'` is the default), `vertices` (body-local `[x, y]` metres), optional endpoint ghosts `ghostBefore` / `ghostAfter` (open chains only) and `handles` (the segment collider handles; segment `i` leaves vertex `i`, so a chain of `n` vertices has `n - 1` handles when open and `n` when closed).
- The return value is a deep `structuredClone` of the live record: mutating the copy never changes the world, and later world edits never flow into an earlier copy, so treat each result as a snapshot and re-read after `setChainVertices` or `spliceChainVertices`.
- A stale handle (never allocated, or after `removeChain`) returns `undefined` and never throws; `getChainSegments` and `getChainMaterial` throw `RangeError: chain handle ... is not live in this world` for the same handle.
- The stored record reflects the current topology: closing an open chain with `setChainVertices` clears the endpoint ghosts, and corner turns recompute under the new vertex list.
- `handles` pairs with segment indices, so `record.handles[i]` can be resolved with `getCollider` to read a segment's material, sensor or collision settings, and compared with `getChainSegments`, which returns the same live list.
- Used together with `getBodyChains` the accessor follows all chains of a body, which is how mass-follow code copies body-local vertices and ghosts to a moved pose before re-attaching them with `setChainVertices`.

### TypeScript signatures

```ts
function getChain(world: World, handle: ChainHandle): ChainRecord | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, createWorld, getBodyChains, getChain, getChainSegments, getCollider, hasChain, removeChain, setChainVertices } from '@danielsimonjr/physjs';
```

### Basic Examples

Reading an open chain returns the full record: body, the validated vertices, the endpoint ghost and the segment handles.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]], { ghostBefore: [3, 0] });
console.log(chain);
console.log(JSON.stringify(getChain(world, chain)));
```
**Out[1]=**
```text
1
{"closed":false,"ghostBefore":[3,0],"body":0,"vertices":[[2,0],[0,0],[-2,0]],"handles":[1,2]}
```

Field access on the returned record: cornerPolicy is stored only when passed, and handles lists one collider per segment.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const loop = addChain(world, frame, [[0, 0], [2, 0], [2, 2], [0, 2]], { closed: true, cornerPolicy: 'box2d' });
const record = getChain(world, loop);
console.log(record.body, record.closed, record.cornerPolicy, record.vertices.length, JSON.stringify(record.handles));
```
**Out[2]=**
```text
0 true box2d 4 [1,2,3,4]
```

### Scope

The record mirrors the chain kind: an open chain keeps its endpoint ghosts, a closed loop omits them.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const open = addChain(world, frame, [[2, 0], [-2, 0]], { ghostBefore: [3, 0], ghostAfter: [-3, 0] });
const loop = addChain(world, frame, [[0, 1], [2, 1], [2, 3], [0, 3]], { closed: true });
console.log(JSON.stringify(getChain(world, open)));
const loopRecord = getChain(world, loop);
console.log(loopRecord.closed, JSON.stringify(loopRecord.ghostBefore), JSON.stringify(loopRecord.ghostAfter));
```
**Out[3]=**
```text
{"closed":false,"ghostBefore":[3,0],"ghostAfter":[-3,0],"body":0,"vertices":[[2,0],[-2,0]],"handles":[1]}
true undefined undefined
```

The copy is independent: mutating it leaves the world record untouched.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const copy = getChain(world, chain);
copy.vertices[0][0] = 99;
console.log(JSON.stringify(getChain(world, chain)));
```
**Out[4]=**
```text
{"closed":false,"body":0,"vertices":[[2,0],[0,0],[-2,0]],"handles":[1,2]}
```

### Properties and Relations

record.handles is the same list getChainSegments returns, and each handle resolves to its segment collider owned by the chain.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const record = getChain(world, chain);
console.log(JSON.stringify(record.handles) === JSON.stringify(getChainSegments(world, chain)), record.body);
const second = getCollider(world, record.handles[1]);
console.log(second.parentChain === chain, hasChain(world, chain));
```
**Out[5]=**
```text
true 0
true true
```

Combined with getBodyChains, one loop reads every chain attached to a body.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
addChain(world, frame, [[0, 1], [0, 3]]);
for (const handle of getBodyChains(world, frame)) {
  const record = getChain(world, handle);
  console.log(handle, record.handles.length, JSON.stringify(record.vertices));
}
```
**Out[6]=**
```text
1 2 [[2,0],[0,0],[-2,0]]
2 1 [[0,1],[0,3]]
```

### Possible Issues

An unknown or stale handle yields undefined instead of an error; only the live-handle helpers throw.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
console.log(getChain(world, 42));
removeChain(world, chain);
console.log(getChain(world, chain), hasChain(world, chain));
try {
  getChainSegments(world, chain);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
undefined
undefined false
RangeError: chain handle 1 is not live in this world
```

The return value is a snapshot: later edits change the world record but never the copy taken earlier.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]], { ghostBefore: [3, 0] });
const snapshot = getChain(world, chain);
setChainVertices(world, chain, [[4, 0], [-4, 0]], { ghostBefore: [5, 0] });
console.log(JSON.stringify(snapshot.vertices), JSON.stringify(getChain(world, chain).vertices));
console.log(JSON.stringify(snapshot.ghostBefore), JSON.stringify(getChain(world, chain).ghostBefore));
```
**Out[8]=**
```text
[[2,0],[0,0],[-2,0]] [[4,0],[-4,0]]
[3,0] [5,0]
```

## See Also

See [`addChain`](addChain.md) to attach the record's chain, [`getChainSegments`](getChainSegments.md) and [`getBodyChains`](getBodyChains.md) for the companion listings, [`setChainVertices`](setChainVertices.md) and [`spliceChainVertices`](spliceChainVertices.md) for the edits this record reflects, and [`removeChain`](removeChain.md) for the operation that makes the handle stale.

[`addChain`](addChain.md) · [`getChainSegments`](getChainSegments.md) · [`getBodyChains`](getBodyChains.md) · [`hasChain`](hasChain.md) · [`setChainVertices`](setChainVertices.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`removeChain`](removeChain.md) · [`getParentChain`](getParentChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L77)

<!-- END GENERATED -->
