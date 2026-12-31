[PhysJS Reference](../../index.md) / [Collision](index.md) / decomposeMesh

# decomposeMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:223`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/decomposition.ts#L223)

**Usage**

```ts
decomposeMesh(vertices, indices, options?)
```

`decomposeMesh(vertices, indices, options?)` splits a closed indexed triangle mesh into convex `ColliderDescriptor` parts in the source frame, each one centred on its own mass and ready for `addColliders`, `principalCompound` or a scenario asset.

## Import

```ts
import { decomposeMesh } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes `[x, y, z]` rows, a flat `number[]`, or a packed typed array such as `Float32Array`; `indices` takes the same numeric input forms (`number[]`, `Uint32Array`, ...) and is read three entries per triangle. `options` must be a plain object; an array throws `TypeError`. A non-finite coordinate, an incomplete packed list, a zero-area triangle of three distinct coordinates (duplicated coordinates are welded away first), or a non-integer, negative or out-of-range index (`RangeError('invalid decomposition index')`) throws before any partitioning.
- The index list must describe a closed, consistently orientable two-manifold surface: every undirected edge shared by exactly two triangles (`RangeError('expected a closed two-manifold triangle mesh')`), one vertex fan per vertex (`RangeError('disconnected mesh vertex fan')`), no intersecting or overlapping triangles (`RangeError('intersecting or overlapping mesh triangles')`), and no zero-volume shell (`RangeError('mesh must enclose positive volume')`). Input winding may mix between triangles; each shell's orientation is derived. Cavities (nested shells) and disconnected solids are preserved through even-odd parity: a solid enclosed by an odd number of surrounding shells fills, an enclosed empty shell becomes a hole.
- Without `resolution` the parts follow the mesh's own planes: a convex mesh comes back as one untouched part, axis-aligned rectangular cells come back as `shape.type = 'box'` with `halfExtents`, and every other part comes back as `shape.type = 'convexPolyhedron'` with explicit `vertices` stored about that part's own centroid, so `offset` carries the translation back into the input frame. After partitioning, the summed part volume must preserve the enclosed volume within a relative `1e-7`, or the call throws `RangeError('convex parts do not preserve source measure')`.
- Work happens in a frame translated to the bounding-box origin and scaled by the longest extent, so large translated coordinates (around 1e7 and beyond) decompose without numerical loss, and every non-box shape passes `validateShape`. An exact partition that visits more than 65536 cells throws `RangeError('mesh partition is too complex, supply a voxel resolution')`.
- Options: `density` (positive number, default 1, spread into every part), `contributesMass`, `fixInternalEdges` (boolean; any other type is a `TypeError`, and the flag is copied onto every descriptor for `addColliders` edge filtering), `maxConvexHulls` (positive safe integer, default 4096; a partition that needs more pieces throws `RangeError('maxConvexHulls exceeded')` instead of overfilling a gap), the material fields `friction`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `restitution`, and other collider keys such as `enabled`, `sensor` or `collisionGroups`. Any other key is a `TypeError` naming the field (`decomposition options has no field "..."`).
- `resolution` (integer in [1, 512], mesh-only) switches to approximate box packing: occupancy is sampled across the longest axis, equal runs merge through rows and layers, and every part is a `box`. Volume error decreases as `resolution` grows. `RangeError('ambiguous voxel section, change the resolution')`, `RangeError('no occupied voxel centres, increase resolution')`, and `RangeError('maxConvexHulls exceeded, reduce resolution')` report sampling failures.
- `convexDecomposition` with `dims: 3` delegates directly to `decomposeMesh`, so the mesh options behave identically there. Consume the parts through `principalCompound` (which recentres and reports the compound frame) plus `addColliders`, or `addColliders` directly on a body.

### TypeScript signatures

```ts
function decomposeMesh(vertices: DecompositionVertices, indices: NumericInput, options?: MeshDecompositionOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addColliders, convexDecomposition, createWorld, decomposeMesh, getMass, pointQuery, principalCompound } from '@danielsimonjr/physjs';
```

### Basic Examples

Decompose an L-shaped prism mesh into its two convex boxes; aligned rectangular cells come back with halfExtents.

**In[1]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const prism = (loop, tris) => {
  const n = loop.length;
  const vertices = [...loop.map((p) => [...p, 0]), ...loop.map((p) => [...p, 1])];
  const caps = tris.flatMap(([i, j, k]) => [k, j, i, i + n, j + n, k + n]);
  const sides = loop.flatMap((_, i) => {
    const j = (i + 1) % n;
    return [i, j, j + n, i, j + n, i + n];
  });
  return { vertices, indices: [...caps, ...sides] };
};
const mesh = prism(L, [[0, 1, 2], [0, 2, 3], [0, 3, 5], [3, 4, 5]]);
const parts = decomposeMesh(mesh.vertices, mesh.indices);
console.log(parts.length + ' ' + parts.map((p) => p.shape.type).join(','));
console.log(JSON.stringify(parts.map((p) => p.offset.map((x) => +x.toFixed(6))).sort((a, b) => (a.join(',') < b.join(',') ? -1 : 1))));
```
**Out[1]=**
```text
2 box,box
[[0.5,2,0.5],[1.5,0.5,0.5]]
```

A convex tetrahedron needs no cut and stays whole as a single convexPolyhedron.

**In[2]:=**
```ts
const vertices = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
const parts = decomposeMesh(vertices, indices);
console.log(parts.length + ' ' + parts[0].shape.type);
```
**Out[2]=**
```text
1 convexPolyhedron
```

### Scope

Cavities and disconnected solids survive in both modes: a hollow cube next to a small cube rebuilds a compound of mass 57 (density 1), and the cavity and the gap read as empty space.

**In[3]:=**
```ts
const cube = (a, b) => {
  const q = [[a, a], [b, a], [b, b], [a, b]];
  const vertices = [...q.map((p) => [...p, a]), ...q.map((p) => [...p, b])];
  const caps = [[0, 1, 2], [0, 2, 3]].flatMap(([i, j, k]) => [k, j, i, i + 4, j + 4, k + 4]);
  const sides = q.flatMap((_, i) => {
    const j = (i + 1) % 4;
    return [i, j, j + 4, i, j + 4, i + 4];
  });
  return { vertices, indices: [...caps, ...sides] };
};
const combine = (...meshes) => {
  const vertices = [];
  const indices = [];
  for (const m of meshes) {
    indices.push(...m.indices.map((i) => i + vertices.length));
    vertices.push(...m.vertices);
  }
  return { vertices, indices };
};
const nest = combine(cube(0, 4), cube(1, 3), cube(5, 6));
for (const [mode, options] of [['exact', {}], ['sampling', { resolution: 24 }]]) {
  const parts = decomposeMesh(nest.vertices, nest.indices, options);
  const w = createWorld({ dims: 3 });
  const frame = principalCompound(w, parts);
  const body = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
  addColliders(w, body, frame.colliders);
  console.log(mode + ' ' + (Math.abs(getMass(w, body) - 57) < 1e-7) + ' ' + (pointQuery(w, [2, 2, 2]).length === 0) + ' ' + (pointQuery(w, [4.5, 4.5, 4.5]).length === 0) + ' ' + (pointQuery(w, [5.5, 5.5, 5.5]).length === 1));
}
```
**Out[3]=**
```text
exact true true true true
sampling true true true true
```

Material fields land on every part: density, friction and the fixInternalEdges flag are spread through the descriptors.

**In[4]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const prism = (loop, tris) => {
  const n = loop.length;
  const vertices = [...loop.map((p) => [...p, 0]), ...loop.map((p) => [...p, 1])];
  const caps = tris.flatMap(([i, j, k]) => [k, j, i, i + n, j + n, k + n]);
  const sides = loop.flatMap((_, i) => {
    const j = (i + 1) % n;
    return [i, j, j + n, i, j + n, i + n];
  });
  return { vertices, indices: [...caps, ...sides] };
};
const mesh = prism(L, [[0, 1, 2], [0, 2, 3], [0, 3, 5], [3, 4, 5]]);
const parts = decomposeMesh(mesh.vertices, mesh.indices, { density: 2, friction: 0.35, fixInternalEdges: true });
console.log(JSON.stringify([parts.map((p) => p.density), parts.map((p) => p.friction), parts.every((p) => p.fixInternalEdges)]));
```
**Out[4]=**
```text
[[2,2],[0.35,0.35],true]
```

### Properties and Relations

convexDecomposition with dims: 3 delegates directly to decomposeMesh, so the descriptor lists agree exactly.

**In[5]:=**
```ts
const vertices = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
const a = convexDecomposition(vertices, indices, { dims: 3 });
const b = decomposeMesh(vertices, indices);
console.log(JSON.stringify(a) === JSON.stringify(b));
```
**Out[5]=**
```text
true
```

The parts attach to a static body with addColliders; point queries read the recess as empty space and the two bars as solid.

**In[6]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const prism = (loop, tris) => {
  const n = loop.length;
  const vertices = [...loop.map((p) => [...p, 0]), ...loop.map((p) => [...p, 1])];
  const caps = tris.flatMap(([i, j, k]) => [k, j, i, i + n, j + n, k + n]);
  const sides = loop.flatMap((_, i) => {
    const j = (i + 1) % n;
    return [i, j, j + n, i, j + n, i + n];
  });
  return { vertices, indices: [...caps, ...sides] };
};
const mesh = prism(L, [[0, 1, 2], [0, 2, 3], [0, 3, 5], [3, 4, 5]]);
const parts = decomposeMesh(mesh.vertices, mesh.indices);
const w = createWorld({ dims: 3 });
addColliders(w, addBody(w, { type: 'static' }), parts);
console.log(pointQuery(w, [2.5, 2.5, 0.5]).length + ' ' + pointQuery(w, [2.5, 0.5, 0.5]).length + ' ' + pointQuery(w, [3.5, 0.5, 0.5]).length);
```
**Out[6]=**
```text
0 1 0
```

Consumed through principalCompound and addColliders, the parts rebuild one rigid compound that preserves the source volume (the tetrahedron's 1/6 at density 1).

**In[7]:=**
```ts
const vertices = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
const parts = decomposeMesh(vertices, indices);
const w = createWorld({ dims: 3 });
const frame = principalCompound(w, parts);
const body = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
addColliders(w, body, frame.colliders);
console.log(Math.abs(getMass(w, body) - 1 / 6) < 1e-9);
```
**Out[7]=**
```text
true
```

### Possible Issues

Mesh integrity is checked before partitioning: open surfaces, duplicated triangles and bad indices all throw. A zero-area triangle needs three distinct collinear coordinates, because duplicated coordinates are welded away first.

**In[8]:=**
```ts
const vertices = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
try {
  decomposeMesh(vertices, indices.slice(3));
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposeMesh(vertices, indices.concat(indices.slice(0, 3)));
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposeMesh(vertices, [0, 1.5, 2]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposeMesh(vertices, [0, 0, 1]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const loop = [[0, 0], [1, 0], [2, 0], [0, 1]];
const n = loop.length;
const prism = [...loop.map((p) => [...p, 0]), ...loop.map((p) => [...p, 1])];
const caps = [[0, 1, 2], [0, 2, 3]].flatMap(([i, j, k]) => [k, j, i, i + n, j + n, k + n]);
const sides = loop.flatMap((_, i) => {
  const j = (i + 1) % n;
  return [i, j, j + n, i, j + n, i + n];
});
try {
  decomposeMesh(prism, [...caps, ...sides]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: expected a closed two-manifold triangle mesh
RangeError: expected a closed two-manifold triangle mesh
RangeError: invalid decomposition index
RangeError: flat or degenerate input
RangeError: degenerate mesh triangle
```

## See Also

Consume the parts through [`principalCompound`](principalCompound.md) or [`addColliders`](addColliders.md); `convexDecomposition` routes 3D work here and [`decomposePolygon`](decomposePolygon.md) covers the 2D case.

[`principalCompound`](../world/principalCompound.md) · [`addColliders`](../world/addColliders.md) · [`convexDecomposition`](convexDecomposition.md) · [`decomposePolygon`](decomposePolygon.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L223`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/decomposition.ts#L223)

<!-- END GENERATED -->
