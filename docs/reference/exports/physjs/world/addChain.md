[PhysJS Reference](../../index.md) / [World](index.md) / addChain

# addChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:174`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L174)

**Usage**

```ts
addChain(world, body, vertices, options?)
```

`addChain(world, body, vertices, options?)` attaches an open polyline or a closed loop of one-sided `segment2d` colliders to a body in body-local coordinates and returns the handle of the attached chain.

## Import

```ts
import { addChain } from '@danielsimonjr/physjs';
```

## Details

- Vertices are body-local `[x, y]` metres: number lists or typed arrays with two finite components each, as in `Float64Array`. Segment colliders receive `density: 1` and `contributesMass: false`, so a chain is massless and never changes the body's mass.
- Chains exist only in a `dims: 2` world; a `dims: 3` world rejects the call.
- Every chain is one-sided: the right side of the directed vertex order is solid. A floor that supports bodies above it must be drawn from larger x to smaller x; contacts, rays and shape casts accept the front face and cull the back face.
- An open chain of n vertices has n − 1 segments; a `closed: true` loop has n, one per vertex, each vertex supplied once (at least 3). Segment `handles[i]` is the edge out of vertex i in body coordinates.
- `cornerPolicy` selects the discrete manifold at shared vertices: `'unique'` (default) gives shared vertices one radial contact owner, `'box2d'` keeps independent Box2D-style segment contacts. The option is stored on the chain record and on every segment collider.
- `ghostBefore` / `ghostAfter` (body-space, open chains only) make the first and last segments behave as if the polyline continued beyond the ends. Each ghost must differ from its endpoint. Corner turns are stored as signed radians per segment and stay exact under any rigid motion.
- `materials` takes one material patch for the whole chain or one per segment and is applied over the other option fields, so a shared patch beats a plain option field and a segment patch beats the shared one.
- Attachment is atomic: an error before or during the segment commit leaves the collider store and the chain counter untouched, so a retry consumes the same chain handle.
- Throws `TypeError` for a non-array vertex list (`expected an array of vertices`), an unknown option key (`chain options has no field "..."`), a non-array or unknown-key material patch, or a `cornerPolicy` other than `'unique'`/`'box2d'` (`cornerPolicy must be 'unique' or 'box2d' on a one-sided segment`). Throws `RangeError` for fewer than 2 vertices (`expected at least 2 vertices`; `expected at least 3 vertices` when closed), a non-finite component, a ghost equal to its endpoint, an edge at most 1e-9 long (`chain edge length is out of range`), intersecting non-adjacent edges (`chain edges must not intersect`), ghosts on a closed chain (`endpoint ghosts require an open one-sided chain`), a 180 degree turn (`a one-sided chain cannot double back`), a `materials` array that is not one or one per segment (`expected one material or one per segment`), or a stale or foreign body handle (`body handle ... is stale or not from this world`).
- Read the record with `getChain` / `getChainSegments`, list chains with `getBodyChains` / `hasChain`, resolve the owner of a segment with `getParentChain`, edit with `setChainVertices` / `spliceChainVertices`, patch coefficients with `setChainMaterial`, detach with `removeChain`; `chain2d` builds the same descriptors without attaching them.

### TypeScript signatures

```ts
function addChain(world: World, body: BodyHandle, vertices: readonly NumericInput[], options?: AttachedChainOptions): ChainHandle
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, addCollider, createWorld, getBodyChains, getChain, getChainMaterial, getChainSegments, getCollider, getParentChain, hasChain, getPosition, raycast, removeChain, setChainMaterial, step } from '@danielsimonjr/physjs';
```

### Basic Examples

The first chain in a fresh world has handle 1; three vertices give two segments, and the record stores closed, body, the validated vertices and the segment handles.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
console.log(chain, segments.length, getBodyChains(world, frame).length, getParentChain(world, segments[0]) === chain);
console.log(JSON.stringify(getChain(world, chain)));
```
**Out[1]=**
```text
1 2 1 true
{"closed":false,"body":0,"vertices":[[2,0],[0,0],[-2,0]],"handles":[1,2]}
```

One material patch per segment is applied over the surface defaults; untouched fields keep their initial values (restitution 0).

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const floor = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]], {
  materials: [{ friction: 0.2 }, { friction: 0.7 }],
});
console.log(getChainMaterial(world, floor, 0).friction, getChainMaterial(world, floor, 1).friction);
console.log(JSON.stringify(getChainMaterial(world, floor, 1)));
```
**Out[2]=**
```text
0.2 0.7
{"friction":0.7,"restitution":0,"rollingResistance":0,"rollingFriction":0,"spinningFriction":0}
```

### Scope

The chain is massless and one-sided with the right side solid: a segment record carries the owner and contributes no mass, and a ball dropped onto a right-to-left floor is supported above it.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, -1], [-2, -1]]);
const segment = getChainSegments(world, chain)[0];
const collider = getCollider(world, segment);
console.log(collider.parentChain, collider.contributesMass);
const ball = addBody(world, { type: 'dynamic', position: [0, 1] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
for (let i = 0; i < 120; i++) step(world, 1 / 120);
console.log(getPosition(world, ball)[1] > -0.9);
```
**Out[3]=**
```text
1 false
true
```

closed: true turns the vertex list into a loop with one segment per vertex, and cornerPolicy is stored on the chain record.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const loop = addChain(world, frame, [[0, 0], [2, 0], [2, 2], [0, 2]], { closed: true, cornerPolicy: 'box2d' });
console.log(getChainSegments(world, loop).length, getBodyChains(world, frame).length, hasChain(world, loop));
console.log(JSON.stringify(getChain(world, loop)));
```
**Out[4]=**
```text
4 1 true
{"closed":true,"cornerPolicy":"box2d","body":0,"vertices":[[0,0],[2,0],[2,2],[0,2]],"handles":[1,2,3,4]}
```

### Properties and Relations

The one-sided owner answers queries from the solid side: a downward ray onto a right-to-left floor hits, and the owner resolves through getParentChain; an upward ray from the back side is culled.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const hit = raycast(world, [1, 2], [0, -1]);
console.log(hit.distance, getParentChain(world, hit.collider));
console.log(raycast(world, [1, -2], [0, 1]));
```
**Out[5]=**
```text
2 1
undefined
```

setChainMaterial patches the whole chain or one segment over the current coefficients, so an unrelated field keeps its value.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]], { friction: 0.3 });
setChainMaterial(world, chain, { friction: 0.8 });
setChainMaterial(world, chain, { restitution: 0.3 }, 1);
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 0).restitution, getChainMaterial(world, chain, 1).restitution);
```
**Out[6]=**
```text
0.8 0.8 0 0.3
```

### Possible Issues

Malformed vertices, degenerate or self-intersecting edges, misplaced ghosts, a wrong materials array and unknown option keys throw before any chain exists.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const attempt = (vertices, options = {}) => {
  try {
    addChain(world, frame, vertices, options);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(null);
attempt([[0, 0]]);
attempt([[0, 0], [1, NaN]]);
attempt([[0, 0], [1e-10, 0]]);
attempt([[0, 0], [4, 4], [4, 0], [0, 4]]);
attempt([[0, 0], [2, 0], [0, 0]], { closed: true, ghostAfter: [2, 0] });
attempt([[0, 0], [3, 0], [3, 3], [3, 5]], { materials: [{ friction: 0.2 }, { restitution: 0.5 }] });
const unknownKey = () => {
  try {
    addChain(world, frame, [[0, 0], [1, 0]], { density: 1 });
  } catch (e) {
    console.log(e.name + ': ' + e.message.split(';')[0]);
  }
};
unknownKey();
```
**Out[7]=**
```text
TypeError: expected an array of vertices
RangeError: expected at least 2 vertices
RangeError: vertices[1][1] must be a finite number; got NaN
RangeError: chain edge length is out of range
RangeError: chain edges must not intersect
RangeError: endpoint ghosts require an open one-sided chain
RangeError: expected one material or one per segment
TypeError: chain options has no field "density"
```

A 180 degree turn is rejected at commit and leaves no chain record; after removeChain the handle goes stale and the read helpers say so.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
try {
  addChain(world, frame, [[0, 0], [1, 0], [0, 0]]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(hasChain(world, 1), getChain(world, 1));
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
removeChain(world, chain);
console.log(hasChain(world, chain), getChain(world, chain));
try {
  getChainSegments(world, chain);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: a one-sided chain cannot double back
false undefined
false undefined
RangeError: chain handle 1 is not live in this world
```

## See Also

See [`getChain`](getChain.md) and [`getChainSegments`](getChainSegments.md) to read an attached chain, [`setChainVertices`](setChainVertices.md) and [`spliceChainVertices`](spliceChainVertices.md) to edit its vertices, [`setChainMaterial`](setChainMaterial.md) to patch segment coefficients, [`removeChain`](removeChain.md) to detach it, and [`chain2d`](chain2d.md) for the descriptor-only builder.

[`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`getBodyChains`](getBodyChains.md) · [`setChainVertices`](setChainVertices.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`setChainMaterial`](setChainMaterial.md) · [`removeChain`](removeChain.md) · [`chain2d`](../collision/chain2d.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L174`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L174)

<!-- END GENERATED -->
