[PhysJS Reference](../../index.md) / [Collision](index.md) / setTerrainGeometry

# setTerrainGeometry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:159`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L159)

**Usage**

```ts
setTerrainGeometry(world, handles, descriptors)
```

`setTerrainGeometry(world, handles, descriptors)` replaces the triangle or segment geometry of an ordered set of live terrain colliders in place — `handles[i]` takes `descriptors[i]` — while keeping every handle, material, mass mode, mask, sensor and enabled flag.

## Import

```ts
import { setTerrainGeometry } from '@danielsimonjr/physjs';
```

## Details

- `handles` is the face list produced by `addColliders` or `addTriangleMesh.body.handles`, and `descriptors` is an array of the same length, normally regenerated with `chain2d`, `triangleMesh` or `heightfield`. Both arguments must be arrays of equal length: anything else throws `RangeError: expected one terrain descriptor per handle`. An empty `handles` list returns immediately and changes nothing.
- Every handle must resolve to a live `triangle` (3-D) or `segment2d` (2-D) collider on one body — the owner is the body of `handles[0]` — and each descriptor's shape type must match its old type. Any dead, owner, kind or type mismatch throws `RangeError: expected live matching terrain on one body`; a non-record descriptor throws `TypeError: terrain descriptor must be an object; got <value>`. The length check runs first, so a count mismatch reports the per-handle error even when the descriptors themselves are wrong. All checks run before any edit (in this function and again in `setColliderShapes`), so a rejected call is atomic and the world keeps its previous geometry.
- Only geometry is replaced: `shape`, `offset`, `rotation`, `oneSided` and the chain settings (`cornerPolicy`, `ghostBefore`, `ghostAfter`). Material and interaction fields of a descriptor are ignored — friction, restitution, sensors, enabled flags and per-face settings stay from the old collider; change them with `setColliderMaterial` or `setSensor` afterwards. `offset` defaults to the body origin and `rotation` to identity when the descriptor omits them, so feed the function descriptors from the module builders, which always carry the face centroid.
- For segment faces `oneSided` defaults to `false` when the descriptor omits it, so a rebuilt chain keeps its one-sided culling only if the descriptors carry `oneSided: true`. For one-sided faces the signed corner angle (`nextTurn` of each face) is recomputed from the descriptor's ghost vertices; an old ghost angle is never reused. A one-sided face cannot be edited through `setColliderShape` alone: it throws on the ghost fields, so route whole-chain edits through this function.
- Segments attached through `addChain` belong to their parent chain and refuse edits here (`RangeError: edit the parent chain instead of its segment`): change those with `setChainVertices` or `spliceChainVertices`. `setTriangleMeshVertices` is a thin wrapper that calls this function with `triangleMesh(vertices, mesh.indices)` over the retained connectivity. Offsets and vertices are metres in body coordinates; a 2-D segment rotation is a single angle in radians, a 3-D triangle rotation a `[x, y, z, w]` quaternion.
- The rebuild keeps the collider handles and their contact slots. Warm contact impulses and cached pair data on the edited faces are discarded, sleeping owners wake, and raycasts, shape casts and continuous collision answer with the new bounds immediately.

### TypeScript signatures

```ts
function setTerrainGeometry(world: World, handles: readonly ColliderHandle[], descriptors: readonly ColliderDescriptor[]): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, addCollider, addColliders, addTriangleMesh, chain2d, createWorld, getChainSegments, getCollider, getPosition, heightfield, raycast, removeCollider, setTerrainGeometry, setTriangleMeshVertices, shapeCast, stepContinuous, triangleMesh } from '@danielsimonjr/physjs';
```

### Basic Examples

Regenerate a ground triangle at a new tilt: the face keeps its handle and friction, and a raycast answers with the new surface.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const handles = addColliders(world, ground, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2], { friction: 0.3 }));
const before = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
setTerrainGeometry(world, handles, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 1, 2]], [0, 1, 2]));
const after = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
console.log(JSON.stringify([before.distance, after.distance, after.collider === handles[0], getCollider(world, handles[0]).friction]));
```
**Out[1]=**
```text
[3,2.75,true,0.3]
```

Descriptor material fields are ignored: friction survives from the face, and omitting oneSided rebuilds a two-sided chain.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const ground = addBody(world, { type: 'static' });
const handles = addColliders(world, ground, chain2d([[2, 0], [0, 1], [-2, 0]], { oneSided: true, friction: 0.7 }));
console.log(handles.length, getCollider(world, handles[0]).oneSided, getCollider(world, handles[0]).friction);
setTerrainGeometry(world, handles, chain2d([[2, 0], [0, 2], [-2, 0]], { friction: 0.9 }));
const face = getCollider(world, handles[0]);
console.log(face.oneSided, face.friction, raycast(world, [1, 3], [0, -1]).distance, raycast(world, [-1, -2], [0, 1]).distance);
```
**Out[2]=**
```text
2 true 0.7
false 0.7 2 3
```

### Scope

One descriptor per handle: an empty list is a no-op and a count mismatch rejects before anything is touched.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const base = addBody(world, { type: 'static' });
const two = addColliders(world, base, chain2d([[-2, 0], [2, 0], [2, 3]]));
setTerrainGeometry(world, [], []);
console.log(two.length, raycast(world, [1, 3], [0, -1]).distance);
try {
  setTerrainGeometry(world, two, [chain2d([[0, 0], [0, 1]])[0]]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[3]=**
```text
2 3
RangeError: expected one terrain descriptor per handle
```

Faces accept only matching-kind descriptors: triangle descriptors on segment handles reject, while a segment list regenerates the corner turns from the new ghost vertices.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const base = addBody(world, { type: 'static' });
const handles = addColliders(world, base, chain2d([[2, 0], [0, 1], [-2, 0]], { oneSided: true }));
console.log(getCollider(world, handles[0]).nextTurn.toFixed(8));
setTerrainGeometry(world, handles, chain2d([[2, 0], [0, 2], [-2, 0]], { oneSided: true }));
console.log(getCollider(world, handles[0]).nextTurn.toFixed(8));
const tri = triangleMesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [0, 1, 2])[0];
try {
  setTerrainGeometry(world, handles, [tri, tri]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
0.92729522
1.57079633
RangeError: expected live matching terrain on one body
```

### Properties and Relations

One call rebuilds a whole heightfield, and shape casts plus continuous collision use the new bounds at once.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree' } });
const ground = addBody(world, { type: 'static' });
const grid = (y) => heightfield([[y, y], [y, y]], { spacing: [2, 2] });
const handles = addColliders(world, ground, grid(0));
const ball = addBody(world, { type: 'dynamic', position: [0.5, 6, 1.5], linearVelocity: [0, -1000, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
const query = () =>
  JSON.stringify([
    raycast(world, [0.5, 5, 1.5], [0, -1, 0]).distance,
    shapeCast(world, { type: 'sphere', radius: 0.25 }, [0.5, 6, 1.5], [0, -10, 0], { excludeBody: ball }).distance,
  ]);
console.log(query(), handles.length);
setTerrainGeometry(world, handles, grid(2));
console.log(query());
stepContinuous(world, 0.01);
console.log(getPosition(world, ball)[1].toFixed(2));
```
**Out[5]=**
```text
[5,5.75] 2
[3,3.75]
2.25
```

`setTriangleMeshVertices` rebuilds the vertices through this function over the retained indices: same face handle, new surface.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]);
setTriangleMeshVertices(world, mesh, [[0, 0, 0], [2, 0, 0], [0, 1, 2]]);
const hit = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
console.log(JSON.stringify([hit.distance, hit.collider === mesh.handles[0], mesh.handles.length]));
```
**Out[6]=**
```text
[2.75,true,1]
```

### Possible Issues

Segments of a chain attached with addChain belong to the parent chain: edit those through setChainVertices, not here.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const base = addBody(world, { type: 'static' });
const chain = addChain(world, base, [[2, 0], [0, 0], [-2, 0]]);
try {
  setTerrainGeometry(world, getChainSegments(world, chain), chain2d([[2, 0], [0, 2], [-2, 0]]));
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(raycast(world, [1, 3], [0, -1]).distance);
```
**Out[7]=**
```text
RangeError: edit the parent chain instead of its segment
3
```

Arrays must match, descriptors must be records with a matching shape type, and every handle must be live.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const handles = addColliders(world, ground, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]));
const triangles = triangleMesh([[0, 0, 0], [2, 0, 0], [0, 1, 2]], [0, 1, 2]);
const attempt = (call) => {
  try {
    call();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setTerrainGeometry(world, 'faces', triangles));
attempt(() => setTerrainGeometry(world, [handles[0]], [triangles[0], triangles[0]]));
attempt(() => setTerrainGeometry(world, [handles[0]], [null]));
attempt(() => setTerrainGeometry(world, [handles[0]], [{ shape: { type: 'segment2d', vertices: [[0, 0], [1, 0]] } }]));
removeCollider(world, handles[0]);
attempt(() => setTerrainGeometry(world, [handles[0]], triangles));
```
**Out[8]=**
```text
RangeError: expected one terrain descriptor per handle
RangeError: expected one terrain descriptor per handle
TypeError: terrain descriptor must be an object; got null
RangeError: expected live matching terrain on one body
RangeError: expected live matching terrain on one body
```

## See Also

See [`chain2d`](chain2d.md), [`heightfield`](heightfield.md) and [`addTriangleMesh`](addTriangleMesh.md) for the descriptor builders this function consumes, and [`setTriangleMeshVertices`](setTriangleMeshVertices.md) for the vertex-editing wrapper over them.

[`chain2d`](chain2d.md) · [`heightfield`](heightfield.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`setTriangleMeshVertices`](setTriangleMeshVertices.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L159`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L159)

<!-- END GENERATED -->
