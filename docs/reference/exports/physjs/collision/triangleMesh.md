[PhysJS Reference](../../index.md) / [Collision](index.md) / triangleMesh

# triangleMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L110)

**Usage**

```ts
triangleMesh(vertices, indices, options?)
```

`triangleMesh(vertices, indices, options?)` turns an indexed 3-D triangle soup into one zero-thickness `triangle` `ColliderDescriptor` per index triple: inert plain data for `addColliders`, `addCollider` or a scenario asset. Vertices are body-frame `[x, y, z]` points in metres; indices are flat zero-based triples.

## Import

```ts
import { triangleMesh } from '@danielsimonjr/physjs';
```

## Details

- `vertices` is a read-only list of `[x, y, z]` points in metres (plain arrays or typed arrays; `ArrayLike<number>`), with at least three entries. `indices` is a flat zero-based list whose length is a positive multiple of three; each entry must be a safe integer in `[0, vertices.length)`. Vertex order in a triple sets the raw face normal `(b - a) x (c - a)`, but a triangle is two-sided: queries return the normal that faces the query direction.
- Each generated face stores the triangle centred on its own vertex mean: `shape.vertices` are relative to `offset`, and the descriptors carry `density: 1` and `contributesMass: false`, so attaching any mesh never changes a body's mass or inertia. The function builds data only - it takes no `World`, mutates nothing, and dimensionality is enforced later by `addColliders` (`triangle is a 3-D shape; this world is 2-D` in a 2-D world).
- `options` (a `SurfaceOptions` object) is copied onto every face: Coulomb friction, restitution and combine rules, rolling/spinning resistance, `contactSkin`, `sensor` and `enabled` flags, contact-event thresholds, collision groups and hooks, and collider-local `surfaceVelocity` in m/s. `density`, `contributesMass`, `offset` and `rotation` are not surface options: the builder fixes them per face. Re-tune individual faces afterwards with `setColliderMaterial` or `setSensor`.
- Faces share vertices but stay distinct colliders, one per index triple, and repeated or overlapping triples are kept as separate faces; `setTerrainGeometry` regenerates them while preserving face handles. `heightfield` delegates to `triangleMesh`, and `addTriangleMesh` wraps it with a retained `TriangleMeshBinding` for `setTriangleMeshVertices`.
- Vertex errors: fewer than three vertices throws `RangeError: expected at least 3 vertices`; a point of the wrong length throws a `TypeError` and a non-finite component throws a `RangeError`, both naming `vertices[i]`. Index errors: an empty list or a length that is not a multiple of three throws `RangeError: expected complete triangle index triples`, and an index that is negative, out of range or not a safe integer throws `RangeError: invalid vertex index at i`.
- A degenerate or collinear face throws `RangeError: triangle requires three non-collinear vertices`. Triangles are 3-D shapes, so attaching the descriptors to a 2-D world throws `RangeError: triangle is a 3-D shape; this world is 2-D`.

### TypeScript signatures

```ts
function triangleMesh(vertices: readonly NumericInput[], indices: NumericInput, options?: SurfaceOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addColliders, createScenario, createWorld, getCollider, heightfield, loadScenario, raycast, serializeScenario, triangleMesh } from '@danielsimonjr/physjs';
```

### Basic Examples

Build one face from a typed-array index list: the descriptor is centred on the vertex mean, with density 1 and no mass contribution.

**In[1]:=**
```ts
const faces = triangleMesh([[0, 0, 0], [3, 0, 0], [0, 0, 3]], new Uint16Array([0, 1, 2]));
const f = faces[0];
console.log(JSON.stringify({ count: faces.length, type: f.shape.type, offset: f.offset, vertices: f.shape.vertices, density: f.density, contributesMass: f.contributesMass }));
```
**Out[1]=**
```text
{"count":1,"type":"triangle","offset":[1,0,1],"vertices":[[-1,0,-1],[2,0,-1],[-1,0,2]],"density":1,"contributesMass":false}
```

Attach the descriptors to a static body translated to `[2, 2, 0]`; a raycast from 1 m above the face plane answers `hit.distance = 1`, and a ray past the hypotenuse misses.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static', position: [2, 2, 0] });
const handles = addColliders(world, ground, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], new Uint32Array([0, 1, 2]), { friction: 0.4 }));
const hit = raycast(world, [2.25, 3, 0.25], [0, -1, 0]);
const miss = raycast(world, [3.25, 3, 1.25], [0, -1, 0]);
const r = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ handles: [...handles], distance: r(hit.distance), normalY: r(hit.normal[1]), friction: getCollider(world, handles[0]).friction, miss: miss === undefined }));
```
**Out[2]=**
```text
{"handles":[1],"distance":1,"normalY":1,"friction":0.4,"miss":true}
```

### Scope

Faces keep their per-index identity: two index triples over shared vertices are two colliders, and each ray hits only its own triangle.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const faces = triangleMesh([[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [0, 2, 1, 1, 2, 3], { friction: 0.2 });
const handles = addColliders(world, ground, faces);
const a = raycast(world, [0.25, 2, 0.5], [0, -1, 0]);
const b = raycast(world, [0.75, 2, 0.75], [0, -1, 0]);
console.log(JSON.stringify([faces.length, handles.length, a.collider === handles[0], b.collider === handles[1]]));
```
**Out[3]=**
```text
[2,2,true,true]
```

The descriptors are inert data: drop them straight into a scenario asset and round trip YAML.

**In[4]:=**
```ts
const colliders = triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]);
const { scenario } = createScenario({ version: 1, world: { dims: 3 }, assets: [{ id: 'pad', body: { type: 'static' }, colliders }], instances: [{ id: 'pad-1', asset: 'pad' }] });
const { world } = loadScenario(serializeScenario(scenario, 'yaml'), 'yaml');
const hit = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
const r = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ type: colliders[0].shape.type, hit: hit !== undefined, distance: r(hit.distance) }));
```
**Out[4]=**
```text
{"type":"triangle","hit":true,"distance":3}
```

### Properties and Relations

`heightfield` is `triangleMesh` with generated vertices and indices: a hand-built grid list equals the heightfield output exactly.

**In[5]:=**
```ts
const grid = triangleMesh([[0, 0, 0], [1, 1, 0], [0, 0, 1], [1, 1, 1]], [0, 2, 3, 0, 3, 1]);
const field = heightfield([[0, 1], [0, 1]]);
console.log(JSON.stringify([grid.length, field.length, JSON.stringify(grid) === JSON.stringify(field)]));
```
**Out[5]=**
```text
[2,2,true]
```

Winding sets the raw normal, but the face is two-sided: each raycast returns the normal that faces its own query direction.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addColliders(world, ground, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]));
const r = (x) => Math.round(x * 1e6) / 1e6;
const fromAbove = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
const fromBelow = raycast(world, [0.5, -3, 0.5], [0, 1, 0]);
console.log(JSON.stringify([r(fromAbove.distance), r(fromAbove.normal[1]), r(fromBelow.normal[1])]));
```
**Out[6]=**
```text
[3,1,-1]
```

### Possible Issues

Index data must be complete, in-range safe-integer triples.

**In[7]:=**
```ts
const vertices = [[0, 0, 0], [1, 0, 0], [1, 1, 0]];
const attempt = (indices) => {
  try {
    triangleMesh(vertices, indices);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2]);
attempt([]);
attempt([1, 2, 3]);
attempt([1, 2, -1]);
attempt([0.5, 1, 2]);
```
**Out[7]=**
```text
RangeError: expected complete triangle index triples
RangeError: expected complete triangle index triples
RangeError: invalid vertex index at 2
RangeError: invalid vertex index at 2
RangeError: invalid vertex index at 0
```

Vertex data must be at least three complete, finite `[x, y, z]` points.

**In[8]:=**
```ts
const attempt = (verts) => {
  try {
    triangleMesh(verts, [0, 1, 2]);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0]]);
attempt([[0, 0, 0], [1, 0, 0], [1, 2]]);
attempt([[0, 0, 0], [1, 0, 0], [Infinity, 0, 0]]);
```
**Out[8]=**
```text
RangeError: expected at least 3 vertices
TypeError: vertices[2] must be an array of 3 numbers; got [1,2]
RangeError: vertices[2][0] must be a finite number; got Infinity
```

A collinear or degenerate face rejects at build time, and the 3-D constraint surfaces when the faces attach.

**In[9]:=**
```ts
const attempt = (verts) => {
  try {
    triangleMesh(verts, [0, 1, 2]);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [2, 0, 0]]);
attempt([[1, 0, 0], [1, 0, 0], [1, 0, 0]]);
const flat = createWorld({ dims: 2 });
const base = addBody(flat, { type: 'static' });
try {
  addColliders(flat, base, triangleMesh([[0, 0, 0], [1, 0, 0], [0, 0, 1]], [0, 1, 2]));
  console.log('accepted');
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: triangle requires three non-collinear vertices
RangeError: triangle requires three non-collinear vertices
RangeError: triangle is a 3-D shape; this world is 2-D
```

## See Also

See [`addTriangleMesh`](addTriangleMesh.md) to attach the faces and retain a vertex-edit binding, [`heightfield`](heightfield.md) and [`chain2d`](chain2d.md) for the other terrain builders, [`setTerrainGeometry`](setTerrainGeometry.md) to regenerate live terrain faces, and [`addColliders`](addColliders.md) for the atomic multi-shape attach underneath.

[`addTriangleMesh`](addTriangleMesh.md) · [`heightfield`](heightfield.md) · [`chain2d`](chain2d.md) · [`setTerrainGeometry`](setTerrainGeometry.md) · [`setTriangleMeshVertices`](setTriangleMeshVertices.md) · [`addColliders`](../world/addColliders.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L110)

<!-- END GENERATED -->
