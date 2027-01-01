[PhysJS Reference](../../index.md) / [Collision](index.md) / decomposeMesh

# decomposeMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:269`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/decomposition.ts#L269)

**Usage**

```ts
decomposeMesh(vertices, indices, options?)
```

Convert an indexed triangle mesh into convex `ColliderDescriptor` parts in the source frame. Each part has its own mass centre. Use the parts with `addColliders`, `principalCompound`, or a scenario asset.

## Import

```ts
import { decomposeMesh } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes `[x, y, z]` rows, a flat `number[]`, or a packed typed array such as `Float32Array`; `indices` takes the same numeric input forms (`number[]`, `Uint32Array`, ...) and is read three entries per triangle. `options` must be a non-null, non-array object; anything else throws `TypeError`. A non-finite coordinate, an incomplete packed list, a non-integer, negative or out-of-range index (`RangeError('invalid decomposition index')`), referenced points with no extent along an axis (`RangeError('flat or degenerate input')`), or a zero-area triangle (`RangeError('degenerate mesh triangle')`) throws before any partitioning. Vertices that no index references do not affect the result.
- Exact and voxel modes require a closed mesh. Vertices with identical coordinates are welded first. The welded index list must then describe a closed, orientable two-manifold surface: every undirected edge shared by exactly two triangles (`RangeError('expected a closed two-manifold triangle mesh')`), one connected triangle fan per vertex (`RangeError('disconnected mesh vertex fan')`), no intersecting or overlapping triangles (`RangeError('intersecting or overlapping mesh triangles')`), a consistent orientation (`RangeError('non-orientable mesh')`), and no shell of negligible volume (`RangeError('mesh shell has negligible volume')`). Input winding may mix between triangles; each shell's orientation is derived. Cavities (nested shells) and disconnected solids are preserved through even-odd parity: a region inside an odd number of shells is solid, and a region inside an even number of shells is empty.
- In `mode: 'exact'`, the cuts follow the mesh's own face planes. A convex mesh comes back as one part, without the redundant vertices that lie inside a flat face or on a straight edge. Cells that are axis-aligned rectangular blocks come back as `shape.type = 'box'` with `halfExtents`, and every other part comes back as `shape.type = 'convexPolyhedron'` with explicit `vertices` stored about that part's own centroid, so `offset` carries the translation back into the input frame. The summed part volume must match the enclosed volume within a relative `1e-7`, or the call throws `RangeError('convex parts do not preserve source measure')`. The number of parts is not guaranteed to be minimal.
- Work happens in a frame translated to the bounding-box minimum corner and scaled by the longest extent. Distances up to `1e-11` of that extent count as coincident, so extremely thin features can be merged or rejected. Every `convexPolyhedron` part is checked with `validateShape`. An exact partition that visits more than 65536 cells throws `RangeError('mesh partition is too complex, supply a voxel resolution')`.
- Options: `density` (positive number, default 1, copied onto every part), `contributesMass`, `fixInternalEdges` (boolean; any other type is a `TypeError`, and the flag is copied onto every descriptor to filter internal face normals between compatible parts of one body), `maxConvexHulls` (positive safe integer, default 4096; in exact or voxel mode, a partition that needs more pieces throws `RangeError('maxConvexHulls exceeded')` instead of overfilling a gap), the material fields `friction`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `restitution`, and other collider keys such as `enabled`, `sensor` or `collisionGroups`. Any other key is a `TypeError` naming the field (`decomposition options has no field "..."`). Collider options are checked when you attach the parts.
- `resolution` (integer in [1, 512]) selects approximate box packing when no mode or V-HACD option is set. Use it with `mode: 'voxels'`. The longest axis gets `resolution` samples and each other axis gets a proportional count, rounded up. Cell centres are tested for occupancy, equal runs merge through rows and layers, and every part is a `box`. The mesh checks still apply, but the `1e-7` volume check does not: the parts describe the sampled solid, so thin gaps can close and thin walls can disappear. `RangeError('ambiguous voxel section, change the resolution')`, `RangeError('no occupied voxel centres, increase resolution')`, and `RangeError('maxConvexHulls exceeded, reduce resolution')` report sampling failures.
- Exact and voxel modes produce parts with disjoint interiors. V-HACD fits convex hulls to occupied voxels. Fitted hulls can overlap and cover small gaps, so compound mass can differ from the source mesh.
- Use `mode: 'vhacd'` to select V-HACD. When you omit `mode`, any V-HACD-specific option also selects it. `resolution` defaults to 16 in this mode.
- In V-HACD mode, `maxConvexHulls` limits splitting. The fit can cover a gap once splitting reaches the limit. The call throws if separate voxel components already exceed the limit.
- `fillMode` defaults to `'flood'`, which fills enclosed cavities. `'raycast'` preserves cavities in a closed mesh. Use `'surface'` for open meshes. It keeps only the voxels that the triangles touch.
- `convexDecomposition` with `dims: 3` delegates directly to `decomposeMesh`, so the mesh options behave identically there. Consume the parts through `principalCompound` (which recentres and reports the compound frame) plus `addColliders`, or give them to `addColliders` directly for a static body or a body with `massFrame: "automatic"`.

### TypeScript signatures

```ts
function decomposeMesh(vertices: DecompositionVertices, indices: NumericInput, options?: MeshDecompositionOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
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
const parts = [...decomposeMesh(mesh.vertices, mesh.indices)].sort((a, b) => a.offset[0] - b.offset[0]);
const round = (v) => v.map((x) => +x.toFixed(6));
assert.deepEqual(parts.map((p) => p.shape.type), ['box', 'box']);
assert.deepEqual(parts.map((p) => round(p.shape.halfExtents)), [[0.5, 1, 0.5], [1.5, 0.5, 0.5]]);
assert.deepEqual(parts.map((p) => round(p.offset)), [[0.5, 2, 0.5], [1.5, 0.5, 0.5]]);
console.log(parts.length + ' ' + parts.map((p) => p.shape.type).join(','));
console.log(JSON.stringify(parts.map((p) => round(p.offset))));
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
assert.equal(parts.length, 1);
assert.equal(parts[0].shape.type, 'convexPolyhedron');
assert.equal(parts[0].shape.vertices.length, 4);
console.log(parts.length + ' ' + parts[0].shape.type);
```
**Out[2]=**
```text
1 convexPolyhedron
```

### Scope

Cavities and disconnected solids survive in exact and voxel modes: a hollow cube next to a small cube rebuilds a compound of mass 57 (density 1), and the cavity and the gap read as empty space.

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
  assert.ok(Math.abs(getMass(w, body) - 57) < 1e-7);
  assert.equal(pointQuery(w, [2, 2, 2]).length, 0);
  assert.equal(pointQuery(w, [4.5, 4.5, 4.5]).length, 0);
  assert.equal(pointQuery(w, [5.5, 5.5, 5.5]).length, 1);
  console.log(mode + ' ' + (Math.abs(getMass(w, body) - 57) < 1e-7) + ' ' + (pointQuery(w, [2, 2, 2]).length === 0) + ' ' + (pointQuery(w, [4.5, 4.5, 4.5]).length === 0) + ' ' + (pointQuery(w, [5.5, 5.5, 5.5]).length === 1));
}
```
**Out[3]=**
```text
exact true true true true
sampling true true true true
```

Collider options land on every part: density, friction and the fixInternalEdges flag are copied onto each descriptor.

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
assert.deepEqual(parts.map((p) => p.density), [2, 2]);
assert.deepEqual(parts.map((p) => p.friction), [0.35, 0.35]);
assert.ok(parts.every((p) => p.fixInternalEdges === true));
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
assert.deepEqual(a, b);
console.log(JSON.stringify(a) === JSON.stringify(b));
```
**Out[5]=**
```text
true
```

The parts attach to a static body with addColliders; point queries read the recess as empty space, the lower bar as solid and a point beyond the end of the bar as empty.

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
assert.equal(pointQuery(w, [2.5, 2.5, 0.5]).length, 0);
assert.equal(pointQuery(w, [2.5, 0.5, 0.5]).length, 1);
assert.equal(pointQuery(w, [3.5, 0.5, 0.5]).length, 0);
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
assert.ok(Math.abs(getMass(w, body) - 1 / 6) < 1e-9);
console.log(Math.abs(getMass(w, body) - 1 / 6) < 1e-9);
```
**Out[7]=**
```text
true
```

### Possible Issues

In exact mode, mesh integrity is checked before partitioning: open surfaces, duplicated triangles, bad indices and flat input all throw. A zero-area triangle throws whether it repeats a corner or has three distinct collinear corners.

**In[8]:=**
```ts
const vertices = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
const report = (v, i, message) =>
  assert.throws(() => decomposeMesh(v, i), (e) => {
    assert.equal(e.name, 'RangeError');
    assert.equal(e.message, message);
    console.log(e.name + ': ' + e.message);
    return true;
  });
// Open surface: one face of the tetrahedron is missing.
report(vertices, indices.slice(3), 'expected a closed two-manifold triangle mesh');
// The first triangle appears twice.
report(vertices, [...indices, ...indices.slice(0, 3)], 'expected a closed two-manifold triangle mesh');
report(vertices, [0, 1.5, 2], 'invalid decomposition index');
// The referenced points have no extent along y and z.
report(vertices, [0, 0, 1], 'flat or degenerate input');
// An extra triangle repeats a corner.
report(vertices, [...indices, 0, 0, 1], 'degenerate mesh triangle');
// The first cap triangle has three collinear corners.
const loop = [[0, 0], [1, 0], [2, 0], [0, 1]];
const n = loop.length;
const prism = [...loop.map((p) => [...p, 0]), ...loop.map((p) => [...p, 1])];
const caps = [[0, 1, 2], [0, 2, 3]].flatMap(([i, j, k]) => [k, j, i, i + n, j + n, k + n]);
const sides = loop.flatMap((_, i) => {
  const j = (i + 1) % n;
  return [i, j, j + n, i, j + n, i + n];
});
report(prism, [...caps, ...sides], 'degenerate mesh triangle');
```
**Out[8]=**
```text
RangeError: expected a closed two-manifold triangle mesh
RangeError: expected a closed two-manifold triangle mesh
RangeError: invalid decomposition index
RangeError: flat or degenerate input
RangeError: degenerate mesh triangle
RangeError: degenerate mesh triangle
```

## See Also

Consume the parts through [`principalCompound`](../world/principalCompound.md) or [`addColliders`](../world/addColliders.md); `convexDecomposition` routes 3D work here and [`decomposePolygon`](decomposePolygon.md) covers the 2D case. See [`VhacdFillMode`](VhacdFillMode.md) for the fill options.

[`principalCompound`](../world/principalCompound.md) · [`addColliders`](../world/addColliders.md) · [`convexDecomposition`](convexDecomposition.md) · [`decomposePolygon`](decomposePolygon.md) · [`VhacdFillMode`](VhacdFillMode.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L269`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/decomposition.ts#L269)

<!-- END GENERATED -->
