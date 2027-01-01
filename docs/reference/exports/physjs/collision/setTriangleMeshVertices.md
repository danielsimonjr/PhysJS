[PhysJS Reference](../../index.md) / [Collision](index.md) / setTriangleMeshVertices

# setTriangleMeshVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:500`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/terrain.ts#L500)

**Usage**

```ts
setTriangleMeshVertices(world, mesh, vertices)
```

`setTriangleMeshVertices(world, mesh, vertices)` moves the vertices of a mesh that `addTriangleMesh` made. The triangles, the collider handles and the materials stay.

## Import

```ts
import { setTriangleMeshVertices } from '@danielsimonjr/physjs';
```

## Details

- `mesh` is the binding from `addTriangleMesh`. It holds the body, the face handles, the index triples and the number of vertices.
- `vertices` is the full list of `[x, y, z]` points in body coordinates, in metres. Its length must be equal to `mesh.vertexCount`.
- The geometry of each face is computed again from the stored indices.
- The binding stays valid. Use it again for the next edit.
- All faces must still be live triangles on the original body, or the call throws a `RangeError`.
- The operation is atomic. A triangle without area throws, and the mesh does not change.
- The binding holds handles without a world identity. With another world, it can change unrelated triangles of that world.

### TypeScript signatures

```ts
function setTriangleMeshVertices(world: World, mesh: TriangleMeshBinding, vertices: readonly NumericInput[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addTriangleMesh, createWorld, getCollider, raycast, setTriangleMeshVertices } from '@danielsimonjr/physjs';
```

### Basic Examples

Lift a triangle by 2 m. A ray from 10 m above then travels 8 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, body, [[0, 0, 0], [0, 0, 3], [3, 0, 0]], [0, 1, 2]);
setTriangleMeshVertices(world, mesh, [[0, 2, 0], [0, 2, 3], [3, 2, 0]]);
const { distance } = raycast(world, [0.5, 10, 0.5], [0, -1, 0]);
assert.ok(Math.abs(distance - 8) < 1e-9);
console.log(distance.toFixed(6));
```
**Out[1]=**
```text
8.000000
```

### Scope

Animate a mesh with 4 vertices and 2 faces in 3 edits. The last height is 3 m, and the first offset is 3 m high.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const grid = (y) => [[0, y, 0], [0, y, 1], [1, y, 1], [1, y, 0]];
const mesh = addTriangleMesh(world, body, grid(0), [0, 1, 2, 0, 2, 3]);
for (const y of [1, 2, 3]) setTriangleMeshVertices(world, mesh, grid(y));
const height = getCollider(world, mesh.handles[0]).offset[1];
assert.equal(mesh.handles.length, 2);
assert.equal(height, 3);
console.log(height);
```
**Out[2]=**
```text
3
```

### Properties and Relations

The friction of 0.9 stays after an edit.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, body, [[0, 0, 0], [0, 0, 1], [1, 0, 0]], [0, 1, 2], { friction: 0.9 });
setTriangleMeshVertices(world, mesh, [[0, 1, 0], [0, 1, 1], [1, 1, 0]]);
const { friction } = getCollider(world, mesh.handles[0]);
assert.equal(friction, 0.9);
console.log(friction);
```
**Out[3]=**
```text
0.9
```

### Possible Issues

The number of vertices cannot change. A mesh of 3 vertices does not accept 4.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const mesh = addTriangleMesh(world, body, [[0, 0, 0], [0, 0, 1], [1, 0, 0]], [0, 1, 2]);
let message = '';
try {
  setTriangleMeshVertices(world, mesh, [[0, 0, 0], [0, 0, 1], [1, 0, 0], [1, 0, 1]]);
} catch (error) {
  message = error.message;
}
assert.equal(message, 'mesh vertex count must be unchanged');
assert.equal(mesh.vertexCount, 3);
console.log(message);
```
**Out[4]=**
```text
mesh vertex count must be unchanged
```

A binding carries no world identity. The binding from world `a` moves the unrelated mesh of world `b` up by 5 m.

**In[5]:=**
```ts
const a = createWorld({ dims: 3 });
const b = createWorld({ dims: 3 });
const points = [[0, 0, 0], [0, 0, 3], [3, 0, 0]];
const ma = addTriangleMesh(a, addBody(a, { type: 'static' }), points, [0, 1, 2]);
const mb = addTriangleMesh(b, addBody(b, { type: 'static' }), points, [0, 1, 2]);
setTriangleMeshVertices(b, ma, points.map(([x, y, z]) => [x, y + 5, z]));
const heights = [getCollider(a, ma.handles[0]).offset[1], getCollider(b, mb.handles[0]).offset[1]];
assert.deepEqual(heights, [0, 5]);
console.log(heights);
```
**Out[5]=**
```text
[0,5]
```

## See Also

See [`addTriangleMesh`](addTriangleMesh.md) for the binding, [`setTerrainGeometry`](setTerrainGeometry.md) for a list of descriptors, and [`triangleMesh`](triangleMesh.md).

[`addTriangleMesh`](addTriangleMesh.md) · [`setTerrainGeometry`](setTerrainGeometry.md) · [`triangleMesh`](triangleMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L500`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/terrain.ts#L500)

<!-- END GENERATED -->
