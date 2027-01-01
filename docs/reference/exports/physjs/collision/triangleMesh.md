[PhysJS Reference](../../index.md) / [Collision](index.md) / triangleMesh

# triangleMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:192`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/terrain.ts#L192)

**Usage**

```ts
triangleMesh(vertices, indices, options?)
```

`triangleMesh(vertices, indices, options?)` turns an indexed 3-D triangle soup into one zero-thickness `triangle` `ColliderDescriptor` per index triple. The result is plain data for `addColliders`, `addCollider` or a scenario asset. Vertices are body-frame `[x, y, z]` points in metres, and indices are flat zero-based triples.

## Import

```ts
import { triangleMesh } from '@danielsimonjr/physjs';
```

## Details

- `vertices` is a plain array of at least three `[x, y, z]` points in metres. Each point can be a plain array or a typed array. `indices` is a flat zero-based list, plain or typed, whose length is a positive multiple of three. Each index must be a safe integer in `[0, vertices.length)`. The function copies the coordinates, so a later change of the input arrays does not change the descriptors.
- The vertex order of a triple `(a, b, c)` sets the winding normal `(b - a) x (c - a)`. By default a triangle is two-sided: a ray can hit it from either side, and the hit normal faces the ray origin whatever the winding. With `oneSided: true`, only the front side is solid, which is the side that the winding normal points to. A ray, a shape query or a contact from the back is ignored. A `oneSided` value that is not a boolean throws a `TypeError`.
- `fixInternalEdges: true` is for a mesh that bodies slide over. Faces with this option on the same body are neighbours when they share an edge or a vertex and have the same contact skin, one-sided setting and masks. A contact at a flat or concave shared edge then never gets a sideways normal, and only one face reports a contact on a convex edge. A pair with a sensor does not use this option.
- Each descriptor stores its triangle centred on the vertex mean: `offset` is the mean of the three vertices in body coordinates, and `shape.vertices` are relative to `offset`. Each descriptor has `density: 1` and `contributesMass: false`, so the attached faces do not change the mass or the inertia of the body. The builder sets no `rotation`, so the faces attach with the identity rotation.
- The other `options` are `SurfaceOptions` that are copied onto every face: `friction`, `restitution`, `rollingFriction`, `spinningFriction`, `rollingResistance`, `youngModulus`, `poissonRatio`, `adhesion`, `userMaterialId`, `combine`, `contactSkin`, `sensor`, `enabled`, the contact-event thresholds, the collision and solver groups, the active masks, and `surfaceVelocity` in collider-local coordinates (m/s). `triangleMesh` does not validate these `SurfaceOptions`. The attach call, such as `addColliders`, validates them. Use `setColliderMaterial` or `setSensor` to change one face after the attach call.
- Each index triple gives a separate descriptor with its own copy of its vertices, so the result holds no shared-vertex connectivity. Repeated or overlapping triples stay as separate faces. `heightfield` gives the same faces for a grid, and it can also omit cells and give each cell its own material. `addTriangleMesh` attaches the faces and returns a binding that keeps the indices for `setTriangleMeshVertices`. `setTerrainGeometry` applies new descriptors to live faces and keeps their handles.
- Vertex errors: a `vertices` value that is not an array or has fewer than three points throws `RangeError: expected at least 3 vertices`. A point of the wrong length throws a `TypeError` and a non-finite component throws a `RangeError`, and both messages name `vertices[i]`. Every vertex is checked, also one that no triple uses.
- Index errors: an empty list, or a length that is not a multiple of three, throws `RangeError: expected complete triangle index triples`. An index that is negative, out of range or not a safe integer throws `RangeError: invalid vertex index at i`, where `i` is the position in `indices`. A triple whose vertices are collinear or repeated throws `RangeError: triangle requires three non-collinear vertices`.
- The function takes no world. The `triangle` shape is 3-D, so an attach call in a 2-D world throws `RangeError: triangle is a 3-D shape; this world is 2-D`. In a 2-D world, use `chain2d`.

### TypeScript signatures

```ts
function triangleMesh(vertices: readonly NumericInput[], indices: NumericInput, options?: TriangleMeshOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, createScenario, createWorld, findContacts, getCollider, heightfield, loadScenario, raycast, serializeScenario, triangleMesh } from '@danielsimonjr/physjs';
```

### Basic Examples

Build one face from a typed-array index list. The descriptor is centred on the vertex mean `[1, 0, 1]`, with density 1 and no mass contribution.

**In[1]:=**
```ts
const faces = triangleMesh([[0, 0, 0], [3, 0, 0], [0, 0, 3]], new Uint16Array([0, 1, 2]));
const f = faces[0];
const json = JSON.stringify({ count: faces.length, type: f.shape.type, offset: f.offset, vertices: f.shape.vertices, density: f.density, contributesMass: f.contributesMass });
assert.deepEqual(JSON.parse(json), {
  count: 1,
  type: 'triangle',
  offset: [1, 0, 1],
  vertices: [[-1, 0, -1], [2, 0, -1], [-1, 0, 2]],
  density: 1,
  contributesMass: false,
});
console.log(json);
```
**Out[1]=**
```text
{"count":1,"type":"triangle","offset":[1,0,1],"vertices":[[-1,0,-1],[2,0,-1],[-1,0,2]],"density":1,"contributesMass":false}
```

Attach the descriptors to a static body at `[2, 2, 0]`. A ray that starts 1 m above the face hits it at a distance of 1 m with an upward normal. A ray outside the hypotenuse misses.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static', position: [2, 2, 0] });
const handles = addColliders(world, ground, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], new Uint32Array([0, 1, 2]), { friction: 0.4 }));
const hit = raycast(world, [2.25, 3, 0.25], [0, -1, 0]);
const miss = raycast(world, [3.25, 3, 1.25], [0, -1, 0]);
assert.deepEqual(handles, [1]);
assert.ok(Math.abs(hit.distance - 1) < 1e-9);
assert.ok(Math.abs(hit.normal[1] - 1) < 1e-9);
assert.equal(getCollider(world, handles[0]).friction, 0.4);
assert.equal(miss, undefined);
const r = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ handles: [...handles], distance: r(hit.distance), normalY: r(hit.normal[1]), friction: getCollider(world, handles[0]).friction, miss: miss === undefined }));
```
**Out[2]=**
```text
{"handles":[1],"distance":1,"normalY":1,"friction":0.4,"miss":true}
```

### Scope

Two index triples over four vertices give 2 separate colliders in index order. Each ray hits only its own triangle.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const faces = triangleMesh([[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [0, 2, 1, 1, 2, 3], { friction: 0.2 });
const handles = addColliders(world, ground, faces);
const a = raycast(world, [0.25, 2, 0.5], [0, -1, 0]);
const b = raycast(world, [0.75, 2, 0.75], [0, -1, 0]);
const result = [faces.length, handles.length, a.collider === handles[0], b.collider === handles[1]];
assert.deepEqual(result, [2, 2, true, true]);
console.log(JSON.stringify(result));
```
**Out[3]=**
```text
[2,2,true,true]
```

The descriptors are plain data, so a scenario asset can hold them. After a YAML round trip, a ray from 3 m above the face hits it at 3 m.

**In[4]:=**
```ts
const colliders = triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]);
const { scenario } = createScenario({ version: 1, world: { dims: 3 }, assets: [{ id: 'pad', body: { type: 'static' }, colliders }], instances: [{ id: 'pad-1', asset: 'pad' }] });
const { world } = loadScenario(serializeScenario(scenario, 'yaml'), 'yaml');
const hit = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
assert.equal(colliders[0].shape.type, 'triangle');
assert.ok(Math.abs(hit.distance - 3) < 1e-9);
const r = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ type: colliders[0].shape.type, hit: hit !== undefined, distance: r(hit.distance) }));
```
**Out[4]=**
```text
{"type":"triangle","hit":true,"distance":3}
```

With `oneSided: true`, only the front side is solid. The winding normal of this face points along +y. A ray from above hits it at 3 m, and a ray from below misses it.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
addColliders(world, addBody(world, { type: 'static' }), triangleMesh([[0, 0, 0], [0, 0, 2], [2, 0, 0]], [0, 1, 2], { oneSided: true }));
const above = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
const below = raycast(world, [0.5, -3, 0.5], [0, 1, 0]);
assert.ok(Math.abs(above.distance - 3) < 1e-9);
assert.equal(below, undefined);
console.log(above.distance.toFixed(6), below === undefined);
```
**Out[5]=**
```text
3.000000 true
```

### Properties and Relations

`heightfield` gives the same 2 descriptors as `triangleMesh` with the grid written by hand.

**In[6]:=**
```ts
const grid = triangleMesh([[0, 0, 0], [1, 1, 0], [0, 0, 1], [1, 1, 1]], [0, 2, 3, 0, 3, 1]);
const field = heightfield([[0, 1], [0, 1]]);
const result = [grid.length, field.length, JSON.stringify(grid) === JSON.stringify(field)];
assert.deepEqual(result, [2, 2, true]);
console.log(JSON.stringify(result));
```
**Out[6]=**
```text
[2,2,true]
```

The winding normal of this face points along -y, but the face is two-sided. A ray from above gets a normal with y = 1, and a ray from below gets a normal with y = -1. Both rays start 3 m from the face.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addColliders(world, ground, triangleMesh([[0, 0, 0], [2, 0, 0], [0, 0, 2]], [0, 1, 2]));
const r = (x) => Math.round(x * 1e6) / 1e6;
const fromAbove = raycast(world, [0.5, 3, 0.5], [0, -1, 0]);
const fromBelow = raycast(world, [0.5, -3, 0.5], [0, 1, 0]);
assert.ok(Math.abs(fromAbove.distance - 3) < 1e-9);
assert.ok(Math.abs(fromBelow.distance - 3) < 1e-9);
assert.ok(Math.abs(fromAbove.normal[1] - 1) < 1e-9);
assert.ok(Math.abs(fromBelow.normal[1] + 1) < 1e-9);
console.log(JSON.stringify([r(fromAbove.distance), r(fromAbove.normal[1]), r(fromBelow.normal[1])]));
```
**Out[7]=**
```text
[3,1,-1]
```

`fixInternalEdges` removes the false contact at the diagonal of a flat square. A sphere near the diagonal has 2 contacts without the option and 1 contact with it.

**In[8]:=**
```ts
const count = (fixInternalEdges) => {
  const world = createWorld({ dims: 3 });
  const square = [[0, 0, 0], [0, 0, 2], [2, 0, 2], [2, 0, 0]];
  addColliders(world, addBody(world, { type: 'static' }), triangleMesh(square, [0, 1, 2, 0, 2, 3], { fixInternalEdges }));
  const body = addBody(world, { type: 'dynamic', position: [0.9, 0.45, 1.1] });
  addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
  return findContacts(world).length;
};
const counts = [count(false), count(true)];
assert.deepEqual(counts, [2, 1]);
console.log(counts);
```
**Out[8]=**
```text
[2,1]
```

### Possible Issues

The indices must be complete triples of safe integers that are in range. The error gives the position of the wrong index.

**In[9]:=**
```ts
const vertices = [[0, 0, 0], [1, 0, 0], [1, 1, 0]];
const attempt = (indices) => {
  try {
    triangleMesh(vertices, indices);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const results = [[1, 2], [], [1, 2, 3], [1, 2, -1], [0.5, 1, 2]].map(attempt);
assert.deepEqual(results, [
  'RangeError: expected complete triangle index triples',
  'RangeError: expected complete triangle index triples',
  'RangeError: invalid vertex index at 2',
  'RangeError: invalid vertex index at 2',
  'RangeError: invalid vertex index at 0',
]);
for (const line of results) console.log(line);
```
**Out[9]=**
```text
RangeError: expected complete triangle index triples
RangeError: expected complete triangle index triples
RangeError: invalid vertex index at 2
RangeError: invalid vertex index at 2
RangeError: invalid vertex index at 0
```

The vertices must be at least three complete, finite `[x, y, z]` points.

**In[10]:=**
```ts
const attempt = (verts) => {
  try {
    triangleMesh(verts, [0, 1, 2]);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const results = [
  [[0, 0, 0], [1, 0, 0]],
  [[0, 0, 0], [1, 0, 0], [1, 2]],
  [[0, 0, 0], [1, 0, 0], [Infinity, 0, 0]],
].map(attempt);
assert.deepEqual(results, [
  'RangeError: expected at least 3 vertices',
  'TypeError: vertices[2] must be an array of 3 numbers; got [1,2]',
  'RangeError: vertices[2][0] must be a finite number; got Infinity',
]);
for (const line of results) console.log(line);
```
**Out[10]=**
```text
RangeError: expected at least 3 vertices
TypeError: vertices[2] must be an array of 3 numbers; got [1,2]
RangeError: vertices[2][0] must be a finite number; got Infinity
```

A collinear face or a face with repeated vertices throws when the descriptors are built. The world dimension is checked only when the faces are attached.

**In[11]:=**
```ts
const attempt = (run) => {
  try {
    run();
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const flat = createWorld({ dims: 2 });
const base = addBody(flat, { type: 'static' });
const faces = triangleMesh([[0, 0, 0], [1, 0, 0], [0, 0, 1]], [0, 1, 2]);
const results = [
  attempt(() => triangleMesh([[0, 0, 0], [1, 0, 0], [2, 0, 0]], [0, 1, 2])),
  attempt(() => triangleMesh([[1, 0, 0], [1, 0, 0], [1, 0, 0]], [0, 1, 2])),
  attempt(() => addColliders(flat, base, faces)),
];
assert.deepEqual(results, [
  'RangeError: triangle requires three non-collinear vertices',
  'RangeError: triangle requires three non-collinear vertices',
  'RangeError: triangle is a 3-D shape; this world is 2-D',
]);
for (const line of results) console.log(line);
```
**Out[11]=**
```text
RangeError: triangle requires three non-collinear vertices
RangeError: triangle requires three non-collinear vertices
RangeError: triangle is a 3-D shape; this world is 2-D
```

## See Also

See [`addTriangleMesh`](addTriangleMesh.md) to attach the faces and keep a binding, [`setTriangleMeshVertices`](setTriangleMeshVertices.md) to move the vertices of a bound mesh, [`heightfield`](heightfield.md) and [`chain2d`](chain2d.md) for the other terrain builders, [`setTerrainGeometry`](setTerrainGeometry.md) to replace the geometry of live terrain faces, and [`addColliders`](../world/addColliders.md) for the atomic attach call.

[`addTriangleMesh`](addTriangleMesh.md) · [`heightfield`](heightfield.md) · [`chain2d`](chain2d.md) · [`setTerrainGeometry`](setTerrainGeometry.md) · [`setTriangleMeshVertices`](setTriangleMeshVertices.md) · [`addColliders`](../world/addColliders.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L192`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/terrain.ts#L192)

<!-- END GENERATED -->
