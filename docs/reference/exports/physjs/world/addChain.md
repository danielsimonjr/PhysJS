[PhysJS Reference](../../index.md) / [World](index.md) / addChain

# addChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:216`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/chains.ts#L216)

**Usage**

```ts
addChain(world, body, vertices, options?)
```

`addChain(world, body, vertices, options?)` attaches a one-sided polyline to `body` in a 2-D world and returns a chain handle. Each edge becomes one `segment2d` collider.

## Import

```ts
import { addChain } from '@danielsimonjr/physjs';
```

## Details

- The vertices are `[x, y]` points in body coordinates, in metres. An open chain of `n` vertices has `n - 1` segments. With `closed: true` it needs at least 3 vertices and has `n` segments.
- Each segment collides only on its right side, seen in the direction from one vertex to the next. For a floor that supports bodies from above, give the vertices from right to left.
- The segments know their neighbours, so a body that slides across a shared vertex does not catch on it.
- `ghostBefore` and `ghostAfter` give the neighbour points of an open chain. A closed chain does not accept them.
- `cornerPolicy` is `"unique"` or `"box2d"`. With `"box2d"`, both segments at a corner can report a contact.
- `materials` holds one patch for all segments or one patch for each segment. Other options, such as `friction` and `collisionGroups`, apply to each segment.
- `userMaterialId` gives all segments a default material ID. It must be a non-negative safe integer. Another value throws a `RangeError`. A patch in `materials` can give its segment a different ID, or clear the ID with 0. The callbacks of `materialMixHooks` get 0 for a segment that has no ID.
- A chain adds no mass to the body.
- An edge that is too short throws a `RangeError`. Two edges that are not neighbours also throw a `RangeError` when they cross or touch. An unknown option throws a `TypeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function addChain(world: World, body: BodyHandle, vertices: readonly NumericInput[], options?: AttachedChainOptions): ChainHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, addCollider, createWorld, getBodyChains, getChainMaterial, getChainSegments, getPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Make a floor of 3 segments.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const count = getChainSegments(world, chain).length;
assert.equal(count, 3);
console.log(count);
```
**Out[1]=**
```text
3
```

### Scope

A closed chain of 4 vertices has 4 segments.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const chain = addChain(world, body, [[0, 0], [4, 0], [4, 4], [0, 4]], { closed: true });
const count = getChainSegments(world, chain).length;
assert.equal(count, 4);
console.log(count);
```
**Out[2]=**
```text
4
```

The default material ID is 7. The patch of segment 1 sets the ID 9, and the patch of segment 2 clears the ID.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const materials = [{}, { userMaterialId: 9 }, { userMaterialId: 0 }];
const chain = addChain(world, body, [[6, 0], [4, 0], [2, 0], [0, 0]], { userMaterialId: 7, materials });
const ids = [0, 1].map((i) => getChainMaterial(world, chain, i).userMaterialId);
const cleared = !('userMaterialId' in getChainMaterial(world, chain, 2));
assert.deepEqual(ids, [7, 9]);
assert.equal(cleared, true);
console.log(ids, cleared);
```
**Out[3]=**
```text
[7,9] true
```

### Properties and Relations

A ball rests on the floor at its radius of 0.5 m.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
addChain(world, addBody(world, { type: 'static' }), [[4, 0], [0, 0], [-4, 0]]);
const ball = addBody(world, { type: 'dynamic', position: [0, 0.6] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
for (let i = 0; i < 120; i++) step(world, 1 / 60);
const y = getPosition(world, ball)[1];
assert.ok(Math.abs(y - 0.5) < 0.01);
console.log(y.toFixed(1));
```
**Out[4]=**
```text
0.5
```

### Possible Issues

A floor with the vertices from left to right faces down. The ball falls through it: its height is below -1 m after 1 s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
addChain(world, addBody(world, { type: 'static' }), [[-4, 0], [0, 0], [4, 0]]);
const ball = addBody(world, { type: 'dynamic', position: [0, 0.6] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
for (let i = 0; i < 60; i++) step(world, 1 / 60);
const fell = getPosition(world, ball)[1] < -1;
assert.equal(fell, true);
console.log(fell);
```
**Out[5]=**
```text
true
```

Edges that cross throw.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
let message = '';
try {
  addChain(world, body, [[0, 0], [2, 2], [2, 0], [0, 2]]);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: chain edges must not intersect');
console.log(message);
```
**Out[6]=**
```text
RangeError: chain edges must not intersect
```

A body handle carries no world identity. With a handle from world `a`, the chain goes to the unrelated first body of world `b`, which gets 1 chain.

**In[7]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const other = addBody(b, { type: 'static' });
addChain(b, fromA, [[1, 0], [0, 0]]);
const count = getBodyChains(b, other).length;
assert.equal(count, 1);
console.log(count);
```
**Out[7]=**
```text
1
```

## See Also

See [`setChainVertices`](setChainVertices.md) and [`spliceChainVertices`](spliceChainVertices.md) to edit the chain, [`setChainMaterial`](setChainMaterial.md) to change its materials, [`removeChain`](removeChain.md), [`getChainSegments`](getChainSegments.md), and [`chain2d`](../collision/chain2d.md) for descriptors without ownership.

[`setChainVertices`](setChainVertices.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`setChainMaterial`](setChainMaterial.md) · [`removeChain`](removeChain.md) · [`getChainSegments`](getChainSegments.md) · [`chain2d`](../collision/chain2d.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L216`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/chains.ts#L216)

<!-- END GENERATED -->
