[PhysJS Reference](../../index.md) / [World](index.md) / spliceChainVertices

# spliceChainVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:220`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L220)

**Usage**

```ts
spliceChainVertices(world, handle, start, deleteCount, inserted?)
```

`spliceChainVertices(world, handle, start, deleteCount, inserted?)` deletes `deleteCount` body-local vertices of an attached chain from index `start`, inserts the `inserted` vertex list in their place, and keeps every surviving segment collider, its settings and the chain topology across the edit.

## Import

```ts
import { spliceChainVertices } from '@danielsimonjr/physjs';
```

## Details

- Vertices are body-local `[x, y]` metres; each entry of `inserted` must be a number list or typed array with two finite components. The call has no return value: the chain keeps its handle, its body and its massless one-sided `segment2d` segments, and the record is re-written through the same commit path as `addChain`.
- `start` and `deleteCount` select a contiguous vertex range: both must be safe integers, `start >= 0` and `deleteCount >= 0`, with `start + deleteCount` at most the current vertex count. Unlike `Array.prototype.splice` the range is validated, not clamped, and the splice never changes `closed`/`open` topology semantics.
- Handle mapping: a surviving vertex keeps its outgoing segment handle, so `handles[i]` stays the edge out of vertex `i`. The first `Math.min(deleteCount, inserted.length)` inserted vertices reuse the deleted slots' outgoing handles in order, and every remaining insertion becomes a new collider whose handle comes from the world's collider counter.
- New and replacement segments inherit the preceding surviving segment's collider settings (materials, surface velocity, sensor, contact skin, groups) from the record processed before them; insertions at index zero inherit the first segment's settings. Kept segments keep their own settings because the retained handle is re-written from the same source record.
- Topology replays unchanged: `closed`, `cornerPolicy` and `ghostBefore` / `ghostAfter` carry over from the old record, so a splice never switches corner ownership or drops endpoint ghosts. An open chain of `n` vertices has `n - 1` segments; a closed loop has `n`.
- Deleting a slot without a replacement detaches that vertex's outgoing segment collider and frees its handle; the collider counter keeps increasing, so later colliders never reuse the freed id.
- The edit is atomic and revalidates the whole polyline before any commit: every edge must be longer than 1e-9 and every pair of non-adjacent edges must neither cross nor touch. A rejected splice leaves the collider store, contact state and next handle counters untouched, so a retry uses the same handles.
- Editing colliders wakes bodies touching the removed or rewritten segments and drops their cached contact impulses; sleepers away from the splice keep their state, and a failed splice wakes nothing.
- Throws `RangeError: invalid chain splice range` for a negative, fractional or out-of-bounds window, `TypeError: expected an array of vertices` for a non-array `inserted`, `RangeError` for a non-finite vertex component, a degenerate edge (`chain edge length is out of range`) or crossing edges (`chain edges must not intersect`), and `RangeError: chain handle N is not live in this world` for a stale handle.
- This is the targeted form of [`setChainVertices`](setChainVertices.md): splice re-keys handles by vertex identity, while a full replace re-keys them by segment index. Read the record with `getChain` / `getChainSegments`, patch coefficients with `setChainMaterial`, detach with `removeChain`.
- Chains live only in 2-D worlds, so the body-local vertices are planar and the splice has no 3-D form.

### TypeScript signatures

```ts
function spliceChainVertices(world: World, handle: ChainHandle, start: number, deleteCount: number, inserted?: readonly NumericInput[]): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, checksum, createWorld, getChain, getChainMaterial, getChainSegments, getParentChain, removeChain, setChainMaterial, setChainVertices, spliceChainVertices } from '@danielsimonjr/physjs';
```

### Basic Examples

Inserting one vertex grows the segment list by one; the surviving vertices keep their outgoing segment handles and the new middle segment takes the next collider handle.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const before = getChainSegments(world, chain);
spliceChainVertices(world, chain, 1, 0, [[1, 0]]);
const after = getChainSegments(world, chain);
console.log(before.length, after.length);
console.log(JSON.stringify(getChain(world, chain)));
console.log(after[0] === before[0], after[2] === before[1]);
```
**Out[1]=**
```text
2 3
{"closed":false,"body":0,"vertices":[[4,0],[1,0],[0,0],[-4,0]],"handles":[1,3,2]}
true true
```

Deleting a vertex without a replacement removes its outgoing segment collider and detaches it from the chain.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const before = getChainSegments(world, chain);
spliceChainVertices(world, chain, 1, 1);
console.log(before.length, getChainSegments(world, chain).length);
console.log(JSON.stringify(getChain(world, chain)));
console.log(getParentChain(world, before[1]));
```
**Out[2]=**
```text
2 1
{"closed":false,"body":0,"vertices":[[4,0],[-4,0]],"handles":[1]}
undefined
```

### Scope

A splice on a closed box2d loop keeps the loop's corner policy and inserts the vertex between two vertices on one side; the record still carries closed: true with one segment per vertex.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[0, 0], [2, 0], [2, 2], [0, 2]], { closed: true, cornerPolicy: 'box2d' });
const before = getChainSegments(world, chain);
spliceChainVertices(world, chain, 2, 0, [[2, 1]]);
const after = getChainSegments(world, chain);
console.log(before.length, after.length);
console.log(JSON.stringify(getChain(world, chain)));
console.log(after[0] === before[0], after[1] === before[1], after[3] === before[2], after[4] === before[3], after[2] === 5);
```
**Out[3]=**
```text
4 5
{"closed":true,"cornerPolicy":"box2d","body":0,"vertices":[[0,0],[2,0],[2,1],[2,2],[0,2]],"handles":[1,2,5,3,4]}
true true true true true
```

Topology and endpoint ghosts replay unchanged, and an insertion at index zero inherits the first segment's coefficients.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]], {
  ghostAfter: [-8, 0],
  materials: [{ friction: 0.2 }, { friction: 0.7 }],
});
spliceChainVertices(world, chain, 0, 0, [[5, 0]]);
console.log(JSON.stringify(getChain(world, chain)));
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 2).friction);
```
**Out[4]=**
```text
{"closed":false,"ghostAfter":[-8,0],"body":0,"vertices":[[5,0],[4,0],[0,0],[-4,0]],"handles":[3,1,2]}
0.2 0.2 0.7
```

### Properties and Relations

A replacement keeps the deleted slot's outgoing segment handle and its collider settings, because the retained handle is rewritten from the same source record.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const before = getChainSegments(world, chain);
setChainMaterial(world, chain, { friction: 0.9 }, 1);
spliceChainVertices(world, chain, 1, 1, [[-1, 0]]);
const after = getChainSegments(world, chain);
console.log(after.join(' '), after[1] === before[1]);
console.log(getChainMaterial(world, chain, 1).friction);
```
**Out[5]=**
```text
1 2 true
0.9
```

Replacing one vertex with several insertions reuses only the first deleted slot in order; the extra insertions become new colliders inheriting the preceding segment's coefficients.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]], {
  materials: [{ friction: 0.2 }, { friction: 0.7 }],
});
spliceChainVertices(world, chain, 1, 1, [[1, 0], [0, 1]]);
const after = getChainSegments(world, chain);
console.log(after.join(' '));
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 2).friction);
```
**Out[6]=**
```text
1 2 3
0.2 0.7 0.7
```

spliceChainVertices and setChainVertices reach the same vertex list, but splice re-keys handles by vertex identity while a full replace re-keys them by segment index.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const a = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const b = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
spliceChainVertices(world, a, 1, 0, [[1, 0]]);
setChainVertices(world, b, [[4, 0], [1, 0], [0, 0], [-4, 0]]);
console.log(JSON.stringify(getChain(world, a)));
console.log(JSON.stringify(getChain(world, b).vertices), getChainSegments(world, b).join(' '));
```
**Out[7]=**
```text
{"closed":false,"body":0,"vertices":[[4,0],[1,0],[0,0],[-4,0]],"handles":[1,5,2]}
[[4,0],[1,0],[0,0],[-4,0]] 3 4 6
```

### Possible Issues

The splice window is validated, not clamped, and the input list is checked before it is read; every rejection leaves the world unchanged.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const before = checksum(world);
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => spliceChainVertices(world, chain, -1, 0));
attempt(() => spliceChainVertices(world, chain, 1.5, 0));
attempt(() => spliceChainVertices(world, chain, 2, 2));
attempt(() => spliceChainVertices(world, chain, 0, 0, NaN));
attempt(() => spliceChainVertices(world, chain, 0, 0, [[0, NaN]]));
console.log(checksum(world) === before);
console.log(JSON.stringify(getChain(world, chain)));
```
**Out[8]=**
```text
RangeError: invalid chain splice range
RangeError: invalid chain splice range
RangeError: invalid chain splice range
TypeError: expected an array of vertices
RangeError: vertices[0][1] must be a finite number; got NaN
true
{"closed":false,"body":0,"vertices":[[4,0],[0,0],[-4,0]],"handles":[1,2]}
```

A splice whose inserted edges cross or touch the existing polyline throws before any commit, and a stale handle is rejected the same way.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const before = checksum(world);
try {
  spliceChainVertices(world, chain, 2, 0, [[0, 3], [0, -3]]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(checksum(world) === before);
removeChain(world, chain);
try {
  spliceChainVertices(world, chain, 1, 0, [[5, 0]]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: chain edges must not intersect
true
RangeError: chain handle 1 is not live in this world
```

## See Also

Related symbols: [`setChainVertices`](setChainVertices.md) for a full replace, [`addChain`](addChain.md) for attachment, [`removeChain`](removeChain.md) for detachment, and [`getChain`](getChain.md) / [`getChainSegments`](getChainSegments.md) for reading the record.

[`setChainVertices`](setChainVertices.md) · [`addChain`](addChain.md) · [`removeChain`](removeChain.md) · [`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`setChainMaterial`](setChainMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L220`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L220)

<!-- END GENERATED -->
