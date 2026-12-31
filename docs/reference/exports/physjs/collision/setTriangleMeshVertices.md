[PhysJS Reference](../../index.md) / [Collision](index.md) / setTriangleMeshVertices

# setTriangleMeshVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:226`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L226)

**Usage**

```ts
setTriangleMeshVertices(world, mesh, vertices)
```

`setTriangleMeshVertices(world, mesh, vertices)` rewrites the body-frame vertex positions of a mesh attached with `addTriangleMesh`, keeping every face handle, index triple and per-face material, sensor and enabled flag in place.

## Import

```ts
import { setTriangleMeshVertices } from '@danielsimonjr/physjs';
```

## Details

- `vertices` holds the new body-frame `[x, y, z]` positions in metres for every vertex of the bound mesh, in the same order as the original `addTriangleMesh` call; plain arrays or typed arrays are accepted. The call returns `undefined` — the surface it changes is the world's collider state, not the binding object.
- Topology is immutable: the face set, face handles and index triples come from the binding's retained `indices` copy, so an edit can move, rotate or deform the surface but can never add, remove or rewire faces. For a topology change, rebuild the descriptors (with `triangleMesh`) and apply them with `setTerrainGeometry`.
- Each face is re-centred on its new vertex mean: the rebuilt `triangle` shape stores its vertices relative to `offset`, with identity rotation, exactly as a fresh `triangleMesh` build would.
- Per-face state survives the edit: friction, restitution, combine rules, contact thresholds, collision masks, surface velocity, `sensor` and `enabled` flags are untouched because the underlying `setColliderShapes` edit replaces geometry only. Re-tune faces with `setColliderMaterial` or `setSensor` at any time, before or after the edit.
- Invariants checked before anything changes: `vertices.length` must equal `mesh.vertexCount` (captured at attach time), `mesh.handles.length * 3` must equal `mesh.indices.length`, and every handle must name a live `triangle` collider whose body is still `mesh.body`. Violations throw `RangeError: mesh vertex count must be unchanged`, `RangeError: invalid triangle mesh connectivity` or `RangeError: expected live mesh triangles on the original body`.
- Vertex validation is identical to `triangleMesh`: a wrong-length point throws `TypeError: vertices[i] must be an array of 3 numbers; got ...`, a non-finite component throws `RangeError: vertices[i][j] must be a finite number; got NaN`, and a newly degenerate face throws `RangeError: triangle requires three non-collinear vertices`.
- The whole edit is atomic: every check and every rebuilt face is validated before any collider changes, so a rejected call leaves the previous surface, materials and physics state exactly in place.
- The zero-thickness faces keep `contributesMass: false`, so a vertex edit never changes the body's mass or inertia. Because positions are body coordinates, the deformed surface follows the body: editing a mesh on a moving or dynamic body deforms it in its own frame.

### TypeScript signatures

```ts
function setTriangleMeshVertices(world: World, mesh: TriangleMeshBinding, vertices: readonly NumericInput[]): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addTriangleMesh, createWorld, getCollider, getMass, raycast, removeCollider, setColliderMaterial, setSensor, setTerrainGeometry, setTriangleMeshVertices, triangleMesh } from '@danielsimonjr/physjs';
```

### Basic Examples

Lift one vertex of a single-face mesh and probe the new surface with a raycast.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2], { friction: 0.35 });
const before = raycast(world, [0.25, 3, 0.25], [0, -1, 0]).distance;
setTriangleMeshVertices(world, mesh, [[0, 0, 0], [2, 0, 0], [0, 2, 2]]);
const hit = raycast(world, [0.25, 3, 0.25], [0, -1, 0]);
const r = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ before: r(before), after: r(hit.distance), sameFace: hit.collider === mesh.handles[0], friction: getCollider(world, mesh.handles[0]).friction }));
```
**Out[1]=**
```text
{"before":3,"after":2.75,"sameFace":true,"friction":0.35}
```

Translate every vertex of a two-face quad; the face handles and index triples are unchanged.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [0, 2, 1, 1, 2, 3]);
setTriangleMeshVertices(world, mesh, [[0, 0.5, 0], [1, 0.5, 0], [0, 0.5, 1], [1, 0.5, 1]]);
const hit = raycast(world, [0.25, 2, 0.25], [0, -1, 0]);
const r = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ handles: [...mesh.handles], indices: [...mesh.indices], face: hit.collider, distance: r(hit.distance) }));
```
**Out[2]=**
```text
{"handles":[1,2],"indices":[0,2,1,1,2,3],"face":1,"distance":1.5}
```

### Scope

Vertices are body coordinates: with the body parked at [2, 1, 0], the same edit raises the world surface from y = 1 to y = 1.5.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static', position: [2, 1, 0] });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]);
const before = raycast(world, [3, 5, 0.5], [0, -1, 0]).distance;
setTriangleMeshVertices(world, mesh, [[0, 0, 0], [2, 1, 0], [0, 0, 2]]);
const hit = raycast(world, [3, 5, 0.5], [0, -1, 0]);
const r = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify([r(before), r(hit.distance), hit.collider === mesh.handles[0]]));
```
**Out[3]=**
```text
[4,3.5,true]
```

Faces stay zero-thickness surface geometry: a vertex edit on a dynamic body never changes the body's mass.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 2 });
const mesh = addTriangleMesh(world, body, [[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]);
setTriangleMeshVertices(world, mesh, [[0, 0, 0], [2, 0, 0], [0, 2, 2]]);
console.log(JSON.stringify([getMass(world, body), getCollider(world, mesh.handles[0]).mass]));
```
**Out[4]=**
```text
[2,0]
```

### Properties and Relations

Per-face tuning set between edits (material on one face, sensor on the other) survives the vertex replacement.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [0, 2, 1, 1, 2, 3], { friction: 0.25 });
setColliderMaterial(world, mesh.handles[0], { friction: 0.75 });
setSensor(world, mesh.handles[1], true);
setTriangleMeshVertices(world, mesh, [[0, 0, 0], [1, 1, 0], [0, 0, 1], [1, 1, 1]]);
console.log(JSON.stringify(mesh.handles.map((h) => { const c = getCollider(world, h); return [h, c.friction, c.sensor === true]; })));
```
**Out[5]=**
```text
[[1,0.75,false],[2,0.25,true]]
```

Passing the binding's `indices` to `setTerrainGeometry` reproduces the same surface, which is the route for topology-changing edits.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]);
const probe = () => raycast(world, [0.25, 3, 0.25], [0, -1, 0]).distance;
setTriangleMeshVertices(world, mesh, [[0, 0, 0], [2, 0, 0], [0, 2, 2]]);
const via = probe();
setTerrainGeometry(world, mesh.handles, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], mesh.indices));
const reset = probe();
setTerrainGeometry(world, mesh.handles, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 2, 2]], mesh.indices));
console.log(JSON.stringify({ via: via, reset: reset, again: probe(), indices: [...mesh.indices] }));
```
**Out[6]=**
```text
{"via":2.75,"reset":3,"again":2.75,"indices":[0,1,2]}
```

### Possible Issues

The vertex count is frozen at attach time, and the binding must still name live triangle colliders on its original body.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const other = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [0, 2, 1, 1, 2, 3]);
const attempt = (binding, verts) => {
  try {
    setTriangleMeshVertices(world, binding, verts);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(mesh, [[0, 0, 0], [1, 0, 0], [0, 0, 1]]);
attempt({ ...mesh, body: other }, [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]]);
removeCollider(world, mesh.handles[1]);
attempt(mesh, [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]]);
```
**Out[7]=**
```text
RangeError: mesh vertex count must be unchanged
RangeError: expected live mesh triangles on the original body
RangeError: expected live mesh triangles on the original body
```

Malformed or degenerate vertex data rejects atomically, leaving the previous surface hit by later queries.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, ground, [[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]);
const attempt = (verts) => {
  try {
    setTriangleMeshVertices(world, mesh, verts);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [2, 0, 0], [1, 2]]);
attempt([[0, 0, 0], [2, 0, 0], [NaN, 0, 0]]);
attempt([[0, 0, 0], [1, 0, 0], [2, 0, 0]]);
const hit = raycast(world, [0.25, 3, 0.25], [0, -1, 0]);
console.log(JSON.stringify({ surface: hit.distance, face: hit.collider }));
```
**Out[8]=**
```text
TypeError: vertices[2] must be an array of 3 numbers; got [1,2]
RangeError: vertices[2][0] must be a finite number; got NaN
RangeError: triangle requires three non-collinear vertices
{"surface":3,"face":1}
```

## See Also

See [`addTriangleMesh`](addTriangleMesh.md) to attach the mesh and obtain the binding, [`triangleMesh`](triangleMesh.md) to build face descriptors without attaching them, [`setTerrainGeometry`](setTerrainGeometry.md) for edits that change indices or touch several terrain faces at once, and [`heightfield`](heightfield.md) plus [`chain2d`](chain2d.md) for grid and polyline terrain.

[`addTriangleMesh`](addTriangleMesh.md) · [`triangleMesh`](triangleMesh.md) · [`setTerrainGeometry`](setTerrainGeometry.md) · [`heightfield`](heightfield.md) · [`chain2d`](chain2d.md) · [`setColliderMaterial`](../world/setColliderMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L226`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L226)

<!-- END GENERATED -->
