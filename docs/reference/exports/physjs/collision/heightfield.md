[PhysJS Reference](../../index.md) / [Collision](index.md) / heightfield

# heightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:331`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/terrain.ts#L331)

**Usage**

```ts
heightfield(heights, options?)
```

`heightfield(heights, options?)` triangulates a rectangular row-major height grid into zero-thickness `triangle` collider descriptors: two per solid grid cell, ready for `addColliders` or a scenario asset.

## Import

```ts
import { heightfield } from '@danielsimonjr/physjs';
```

## Details

- `heights` is a plain array of rows in order of increasing z: `heights[z][x]` is the height in metres, relative to `origin[1]`, at column `x` and row `z`. The vertex at `(x, z)` is `[origin[0] + x * spacing[0], origin[1] + heights[z][x], origin[2] + z * spacing[1]]` in body coordinates. Thus columns run along +x, rows run along +z and heights displace along +y. Each row can be a plain array or a typed array. A height is a finite number, which can be negative, or `NaN` for a missing vertex.
- The grid needs at least 2 rows of at least 2 heights, and every row must have the length of `heights[0]`. A grid of `r` rows and `c` columns without holes produces `2 * (r - 1) * (c - 1)` descriptors, cell by cell in row order. For the cell with its smallest corner at `(x, z)`, call the corners `a = (x, z)`, `b = (x + 1, z)`, `c = (x, z + 1)` and `d = (x + 1, z + 1)`. The two faces are `(a, c, d)` and `(a, d, b)`. With `clockwise: true`, the cell uses the other diagonal, and the faces are `(a, c, b)` and `(b, c, d)`. In both cases, the normal `(q - p) x (r - p)` of a face `(p, q, r)` has a positive y component for all heights.
- `holes` is an optional mask of `r - 1` rows with `c - 1` booleans. The value `true` at `holes[z][x]` removes the two faces of that cell. A `NaN` height removes the faces of each cell that uses the vertex, thus up to four cells. When no cell stays solid, the result is an empty array.
- `materials` is an optional palette, and `materialIds[z][x]` is the palette index of a cell. The palette entry replaces the shared surface values, such as `friction`, for the two faces of the cell. An entry accepts only the material coefficients: `friction`, `restitution`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `youngModulus`, `poissonRatio` and `adhesion`. A palette with one entry applies to all cells when `materialIds` is absent. A palette with more entries needs `materialIds`.
- Each descriptor stores its triangle centred on the face centroid: `offset` is the mean of the three vertices in body coordinates, and `shape.vertices` are relative to `offset`. Each descriptor has `density: 1` and `contributesMass: false`, so the attached faces do not change the mass or the inertia of the body.
- `origin` defaults to `[0, 0, 0]` and `spacing` to `[1, 1]`, both in metres. `clockwise` defaults to `false`. `oneSided`, a boolean, is copied onto every face. The other `options` are `SurfaceOptions` that are copied onto every face: `friction`, `restitution`, `rollingFriction`, `spinningFriction`, `rollingResistance`, `youngModulus`, `poissonRatio`, `adhesion`, `userMaterialId`, `fixInternalEdges`, `combine`, `contactSkin`, `sensor`, `enabled`, the contact-event thresholds, the collision and solver groups, the active masks, and `surfaceVelocity` in collider-local coordinates (m/s). `heightfield` does not validate these `SurfaceOptions`. The attach call, such as `addColliders`, validates them.
- Checks run in this order: `clockwise`, `origin`, `spacing`, the grid, `holes`, the palette and `materialIds`. A `clockwise` value that is not a boolean throws a `TypeError`. For `origin` and `spacing`, a wrong length or type throws a `TypeError`, and a non-finite `origin` component or a `spacing` component that is not finite and positive throws a `RangeError`. A `heights` value that is not an array, has fewer than 2 rows, or has a first row with fewer than 2 heights throws `RangeError: expected a rectangular grid at least 2 by 2`. Then each row is read in order: a wrong-length row throws `RangeError: heights[z] must have length <c>`, and an infinite height or a value that is not a number throws `RangeError: heights[z][x] must be a finite number or NaN`. A mask, a palette or an index list with a wrong size throws a `RangeError`, and so does an index outside the palette. A hole value that is not a boolean throws a `TypeError`.
- Without holes and a palette, the result is equal to a `triangleMesh` build over the same vertices and faces. Each face has its own copy of its vertices, so the result holds no shared-vertex connectivity. By default the faces are two-sided: a ray can hit a face from above or below, and the hit normal faces the ray origin. With `oneSided: true`, only the upper side (+y) is solid.
- With `fixInternalEdges: true`, a body that slides over the terrain gets no sideways contact normal at a flat or concave edge between two faces. The two faces must be on the same body, with the same option, contact skin and masks.
- The `triangle` shape is 3-D, so the descriptors can be attached only in a 3-D world. In a 2-D world, use `heightfield2d` or `chain2d`. To change attached faces in place, pass the descriptors of a new grid with the same number of faces to `setTerrainGeometry`. When holes or materials change, attach the terrain with `addHeightfield` instead. It takes these options, but in a 3-D world it rejects `oneSided` and `userMaterialId` with a `TypeError`. `setHeightfieldHeights`, `setHeightfieldHoles` and `setHeightfieldMaterial` edit it. A cell that stays solid keeps its collider handles.

### TypeScript signatures

```ts
function heightfield(heights: readonly NumericInput[], options?: HeightfieldOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, addHeightfield, createWorld, findContacts, getHeightfieldColliders, getMass, heightfield, raycast, setHeightfieldHoles, triangleMesh } from '@danielsimonjr/physjs';
```

### Basic Examples

A 2x2 grid of heights yields two triangle descriptors, each stored centred on its face centroid.

**In[1]:=**
```ts
const parts = heightfield([[0, 3], [3, 0]], { spacing: [3, 3] });
assert.equal(parts.length, 2);
assert.deepEqual(parts[0].shape.vertices, [[-1, -1, -2], [-1, 2, 1], [2, -1, 1]]);
assert.deepEqual(parts[0].offset, [1, 1, 2]);
assert.deepEqual(parts[1].shape.vertices, [[-2, -1, -1], [1, -1, 2], [1, 2, -1]]);
assert.deepEqual(parts[1].offset, [2, 1, 1]);
assert.ok(parts.every((p) => p.density === 1 && p.contributesMass === false));
console.log(parts.length);
console.log(JSON.stringify(parts[0]));
console.log(JSON.stringify(parts[1]));
```
**Out[1]=**
```text
2
{"shape":{"type":"triangle","vertices":[[-1,-1,-2],[-1,2,1],[2,-1,1]]},"offset":[1,1,2],"density":1,"contributesMass":false}
{"shape":{"type":"triangle","vertices":[[-2,-1,-1],[1,-1,2],[1,2,-1]]},"offset":[2,1,1],"density":1,"contributesMass":false}
```

`origin` and `spacing` place the vertices, and a surface option such as `friction` is copied onto every face; mass contribution stays off.

**In[2]:=**
```ts
const parts = heightfield([[0, 3], [0, 3]], { origin: [1, 7, -2], spacing: [3, 3], friction: 0.3 });
assert.equal(parts.length, 2);
assert.ok(parts.every((p) => p.friction === 0.3 && p.density === 1 && p.contributesMass === false));
assert.equal(JSON.stringify(parts.map((p) => p.offset)), '[[2,8,0],[3,9,-1]]');
console.log(parts.length);
console.log(JSON.stringify([parts[0].friction, parts[0].density, parts[0].contributesMass === false]));
console.log(JSON.stringify(parts.map((p) => p.offset)));
```
**Out[2]=**
```text
2
[0.3,1,true]
[[2,8,0],[3,9,-1]]
```

### Scope

Without holes, the face count follows the cell count: `2 * (r - 1) * (c - 1)` descriptors for an r-by-c grid.

**In[3]:=**
```ts
const twoByThree = heightfield([[0, 0, 0], [0, 0, 0]]);
const fourByFour = heightfield([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
assert.equal(twoByThree.length, 2 * (2 - 1) * (3 - 1));
assert.equal(twoByThree.length, 4);
assert.equal(fourByFour.length, 2 * (4 - 1) * (4 - 1));
assert.equal(fourByFour.length, 18);
console.log(JSON.stringify([twoByThree.length, fourByFour.length]));
```
**Out[3]=**
```text
[4,18]
```

`heightfield` gives the same descriptors as a `triangleMesh` build over the same vertices and index triples.

**In[4]:=**
```ts
const vertices = [[0, 0, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1]];
const grid = heightfield([[0, 1], [1, 0]]);
const soup = triangleMesh(vertices, [0, 2, 3, 0, 3, 1]);
assert.equal(JSON.stringify(grid), JSON.stringify(soup));
console.log(JSON.stringify(grid) === JSON.stringify(soup));
```
**Out[4]=**
```text
true
```

A `NaN` height and a `holes` mask both remove cells. The grid has 4 cells (8 faces). The `NaN` at a corner of the grid removes 1 cell, and the mask removes 1 more, so 4 faces stay. A `NaN` in the centre removes all cells and gives 0 faces.

**In[5]:=**
```ts
const flat = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
const full = heightfield(flat).length;
const some = heightfield([[NaN, 0, 0], [0, 0, 0], [0, 0, 0]], { holes: [[false, false], [false, true]] }).length;
const none = heightfield([[0, 0, 0], [0, NaN, 0], [0, 0, 0]]).length;
assert.deepEqual([full, some, none], [8, 4, 0]);
console.log([full, some, none]);
```
**Out[5]=**
```text
[8,4,0]
```

A palette gives each cell its own material. The first cell has a friction of 0.1 and the second cell 0.9. Both keep the shared restitution of 0.2.

**In[6]:=**
```ts
const faces = heightfield([[0, 0, 0], [0, 0, 0]], {
  restitution: 0.2,
  materials: [{ friction: 0.1 }, { friction: 0.9 }],
  materialIds: [[0, 1]],
});
const frictions = faces.map((f) => f.friction);
assert.deepEqual(frictions, [0.1, 0.1, 0.9, 0.9]);
assert.ok(faces.every((f) => f.restitution === 0.2));
console.log(frictions);
```
**Out[6]=**
```text
[0.1,0.1,0.9,0.9]
```

### Properties and Relations

On a flat 2-by-3 grid, all four triangles (two per cell) are wound so their normals point along +y.

**In[7]:=**
```ts
const faces = heightfield([[0, 0, 0], [0, 0, 0]]);
const normals = faces.map(({ shape }) => {
  const [a, b, c] = shape.vertices;
  const [ux, uy, uz] = b.map((x, k) => x - a[k]);
  const [vx, vy, vz] = c.map((x, k) => x - a[k]);
  const m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  return m.map((x) => Math.round(x * 1e9) / 1e9);
});
assert.equal(faces.length, 4);
assert.equal(JSON.stringify(normals), '[[0,1,0],[0,1,0],[0,1,0],[0,1,0]]');
console.log(JSON.stringify(normals));
```
**Out[7]=**
```text
[[0,1,0],[0,1,0],[0,1,0],[0,1,0]]
```

`clockwise` changes the diagonal of each cell, but the normals still point up. For a cell of 1 m by 1 m, the y component of each normal `(q - p) x (r - p)` is 1.

**In[8]:=**
```ts
const grid = [[0, 3], [1, -2]];
const up = [false, true].map((clockwise) =>
  heightfield(grid, { clockwise }).map(({ shape: { vertices: [p, q, r] } }) =>
    Math.round(((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2])) * 1e9) / 1e9
  )
);
assert.deepEqual(up, [[1, 1], [1, 1]]);
console.log(up);
```
**Out[8]=**
```text
[[1,1],[1,1]]
```

Attached to a static body, the surface can be hit by a ray. The terrain rises 1 m for each 2 m along +x, so the unit normal at the hit is `[-1, 2, 0] / sqrt(5)`. The example prints the normal multiplied by `sqrt(5)`.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const faces = heightfield([[0, 1, 2], [0, 1, 2]], { origin: [-2, 1, -1], spacing: [2, 2], friction: 0.4 });
const handles = addColliders(world, addBody(world, { type: 'static' }), faces);
const hit = raycast(world, [1, 4, 0.25], [0, -1, 0]);
const n = hit.normal.map((x) => Math.round(x * Math.sqrt(5) * 1e9) / 1e9);
assert.equal(hit.collider, handles[2]);
assert.ok(Math.abs(hit.distance - 1.5) < 1e-12);
[-1, 2, 0].forEach((x, k) => assert.ok(Math.abs(hit.normal[k] - x / Math.sqrt(5)) < 1e-12));
console.log(JSON.stringify([hit.collider === handles[2], hit.distance, n]));
```
**Out[9]=**
```text
[true,1.5,[-1,2,0]]
```

`fixInternalEdges` removes the sideways contact at the seam between two cells. A sphere near the seam at x = 1 has 2 contacts without the option, and one of them is not vertical. With the option it has 1 vertical contact.

**In[10]:=**
```ts
const contacts = (fixInternalEdges) => {
  const world = createWorld({ dims: 3 });
  addColliders(world, addBody(world, { type: 'static' }), heightfield([[0, 0, 0], [0, 0, 0]], { fixInternalEdges }));
  const body = addBody(world, { type: 'dynamic', position: [0.9, 0.45, 0.5] });
  addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
  return findContacts(world).map(({ normal }) => Math.abs(normal[1]) > 1 - 1e-9);
};
const vertical = [contacts(false), contacts(true)];
assert.deepEqual(vertical, [[true, false], [true]]);
assert.deepEqual(vertical.map((v) => v.length), [2, 1]);
console.log(vertical);
```
**Out[10]=**
```text
[[true,false],[true]]
```

The faces do not contribute mass: a dynamic body with an explicit mass of 5 kg keeps that mass after the attach call.

**In[11]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const handles = addColliders(world, body, heightfield([[0, 0], [0, 0]]));
assert.equal(getMass(world, body), 5);
assert.equal(handles.length, 2);
console.log(JSON.stringify([getMass(world, body), handles.length]));
```
**Out[11]=**
```text
[5,2]
```

`addHeightfield` takes the same grid and keeps it editable. A hole in the first cell removes its 2 colliders, the other 2 keep their handles, and a ray through the hole hits nothing.

**In[12]:=**
```ts
const world = createWorld({ dims: 3 });
const terrain = addHeightfield(world, addBody(world, { type: 'static' }), [[0, 0, 0], [0, 0, 0]]);
const before = getHeightfieldColliders(world, terrain);
setHeightfieldHoles(world, terrain, [[true, false]]);
const after = getHeightfieldColliders(world, terrain);
const miss = raycast(world, [0.25, 1, 0.5], [0, -1, 0]);
assert.deepEqual([before.length, after.length], [4, 2]);
assert.deepEqual(after, before.slice(2));
assert.equal(miss, undefined);
console.log([before.length, after.length], miss === undefined);
```
**Out[12]=**
```text
[4,2] true
```

### Possible Issues

`origin` and `spacing` are checked before the grid: wrong values reject with messages naming the option field and index.

**In[13]:=**
```ts
const attempt = (heights, options) => {
  try {
    heightfield(heights, options);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const spacing = attempt([[0, 0], [0, 0]], { spacing: [1, -1] });
const origin = attempt([[0, 0], [0, 0]], { origin: [0, Infinity, 0] });
assert.equal(spacing, 'RangeError: spacing[1] must be a finite number > 0; got -1');
assert.equal(origin, 'RangeError: origin[1] must be a finite number; got Infinity');
console.log(spacing);
console.log(origin);
```
**Out[13]=**
```text
RangeError: spacing[1] must be a finite number > 0; got -1
RangeError: origin[1] must be a finite number; got Infinity
```

The grid itself must be rectangular and at least 2 by 2, and a height cannot be infinite. These checks run before any face is built.

**In[14]:=**
```ts
const attempt = (heights) => {
  try {
    heightfield(heights);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const results = [[[0, 0], [0]], [0, 0], [[0, 0]], [[0, Infinity], [0, 0]]].map(attempt);
assert.equal(results[0], 'RangeError: heights[1] must have length 2');
assert.equal(results[1], 'RangeError: expected a rectangular grid at least 2 by 2');
assert.equal(results[2], 'RangeError: expected a rectangular grid at least 2 by 2');
assert.equal(results[3], 'RangeError: heights[0][1] must be a finite number or NaN');
for (const line of results) console.log(line);
```
**Out[14]=**
```text
RangeError: heights[1] must have length 2
RangeError: expected a rectangular grid at least 2 by 2
RangeError: expected a rectangular grid at least 2 by 2
RangeError: heights[0][1] must be a finite number or NaN
```

A palette with 2 materials needs `materialIds`, and each index must be in the palette.

**In[15]:=**
```ts
const attempt = (options) => {
  try {
    heightfield([[0, 0], [0, 0]], options);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const materials = [{ friction: 0.1 }, { friction: 0.9 }];
const results = [attempt({ materials }), attempt({ materials, materialIds: [[2]] })];
assert.equal(materials.length, 2);
assert.deepEqual(results, [
  'RangeError: materialIds is required when multiple materials are supplied',
  'RangeError: materialIds[0][0] must be an integer in [0, 1]',
]);
for (const line of results) console.log(line);
```
**Out[15]=**
```text
RangeError: materialIds is required when multiple materials are supplied
RangeError: materialIds[0][0] must be an integer in [0, 1]
```

`heightfield` copies the surface options without validation, so a wrong value fails only in the attach call.

**In[16]:=**
```ts
const parts = heightfield([[0, 0], [0, 0]], { friction: -1 });
assert.equal(parts.length, 2);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
let message = 'accepted';
try {
  addColliders(world, ground, parts);
} catch (e) {
  message = e.name + ': ' + e.message;
}
assert.equal(message, 'RangeError: friction must be a finite number >= 0; got -1');
console.log(message);
```
**Out[16]=**
```text
RangeError: friction must be a finite number >= 0; got -1
```

## See Also

See [`chain2d`](chain2d.md) for the 2-D polyline builder of the same module, [`triangleMesh`](triangleMesh.md) for the indexed builder, [`addTriangleMesh`](addTriangleMesh.md) to attach an indexed triangle soup and keep its connectivity for vertex edits, and [`setTerrainGeometry`](setTerrainGeometry.md) to replace live terrain faces.

[`chain2d`](chain2d.md) · [`triangleMesh`](triangleMesh.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`setTerrainGeometry`](setTerrainGeometry.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L331`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/terrain.ts#L331)

<!-- END GENERATED -->
