[PhysJS Reference](../../index.md) / [Collision](index.md) / heightfield

# heightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L131)

**Usage**

```ts
heightfield(heights, options?)
```

`heightfield(heights, options?)` triangulates a rectangular row-major height grid into zero-thickness `triangle` collider descriptors: two per grid cell, ready for `addColliders` or a scenario asset.

## Import

```ts
import { heightfield } from '@danielsimonjr/physjs';
```

## Details

- `heights` is a plain array of rows in order of increasing z: `heights[z][x]` is the height in metres, relative to `origin[1]`, at column `x` and row `z`. The vertex at `(x, z)` is `[origin[0] + x * spacing[0], origin[1] + heights[z][x], origin[2] + z * spacing[1]]` in body coordinates. Thus columns run along +x, rows run along +z and heights displace along +y. Each row can be a plain array or a typed array. Every height must be a finite number and can be negative.
- The grid needs at least 2 rows of at least 2 heights, and every row must have the length of `heights[0]`. A grid of `r` rows and `c` columns produces `2 * (r - 1) * (c - 1)` descriptors. Vertices are numbered row by row. For the cell whose corner with the largest `x` and `z` is vertex `i`, the two faces are `(i - c - 1, i - 1, i)` and `(i - c - 1, i, i - c)`. With this winding, the normal `(b - a) x (d - a)` of a face `(a, b, d)` has a positive y component for all heights.
- Each descriptor stores its triangle centred on the face centroid: `offset` is the mean of the three vertices in body coordinates, and `shape.vertices` are relative to `offset`. Each descriptor has `density: 1` and `contributesMass: false`, so the attached faces do not change the mass or the inertia of the body.
- `origin` defaults to `[0, 0, 0]` and `spacing` to `[1, 1]`, both in metres. The other `options` are `SurfaceOptions` that are copied onto every face: `friction`, `restitution`, `rollingFriction`, `spinningFriction`, `rollingResistance`, `combine`, `contactSkin`, `sensor`, `enabled`, the contact-event thresholds, the collision and solver groups, the active masks, and `surfaceVelocity` in collider-local coordinates (m/s). `heightfield` does not validate these options. The attach call, such as `addColliders`, validates them.
- Checks run in this order. First `origin`, then `spacing`: a wrong length or type throws a `TypeError`, a non-finite `origin` component or a `spacing` component that is not finite and positive throws a `RangeError`. Then a `heights` value that is not an array, has fewer than 2 rows, or has a first row with fewer than 2 heights throws `RangeError: expected a rectangular grid at least 2 by 2`. Then each row is read in order: a wrong-length row throws a `TypeError` that names `heights[z]`, and a non-finite height throws `RangeError: heights[z][x] must be a finite number; got ...`.
- Internally the call is a `triangleMesh` build over the generated vertices and indices. Each face has its own copy of its vertices, so the result holds no shared-vertex connectivity. The faces are two-sided: a ray can hit a face from above or below, and the hit normal faces the ray origin.
- The `triangle` shape is 3-D, so the descriptors can be attached only in a 3-D world. In a 2-D world, use `chain2d`. To change live terrain in place, build a new grid of the same size and pass its descriptors to `setTerrainGeometry`.

### TypeScript signatures

```ts
function heightfield(heights: readonly NumericInput[], options?: HeightfieldOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { heightfield, triangleMesh, addColliders, addBody, createWorld, getMass, raycast } from '@danielsimonjr/physjs';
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

The face count follows the cell count: `2 * (r - 1) * (c - 1)` descriptors for an r-by-c grid.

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

`heightfield` is a `triangleMesh` build over the generated vertices and index triples: the two calls produce identical descriptors.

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

### Properties and Relations

On a flat 2-by-3 grid, all four triangles (two per cell) are wound so their normals point along +y.

**In[5]:=**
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
**Out[5]=**
```text
[[0,1,0],[0,1,0],[0,1,0],[0,1,0]]
```

Attached to a static body, the surface can be hit by a ray. The terrain rises 1 m for each 2 m along +x, so the unit normal at the hit is `[-1, 2, 0] / sqrt(5)`. The example prints the normal multiplied by `sqrt(5)`.

**In[6]:=**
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
**Out[6]=**
```text
[true,1.5,[-1,2,0]]
```

The faces do not contribute mass: a dynamic body with an explicit mass of 5 kg keeps that mass after the attach call.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const handles = addColliders(world, body, heightfield([[0, 0], [0, 0]]));
assert.equal(getMass(world, body), 5);
assert.equal(handles.length, 2);
console.log(JSON.stringify([getMass(world, body), handles.length]));
```
**Out[7]=**
```text
[5,2]
```

### Possible Issues

`origin` and `spacing` are checked before the grid: wrong values reject with messages naming the option field and index.

**In[8]:=**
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
**Out[8]=**
```text
RangeError: spacing[1] must be a finite number > 0; got -1
RangeError: origin[1] must be a finite number; got Infinity
```

The grid itself must be rectangular and at least 2 by 2, with finite heights. These checks run before any face is built.

**In[9]:=**
```ts
const attempt = (heights) => {
  try {
    heightfield(heights);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const results = [[[0, 0], [0]], [0, 0], [[0, 0]], [[0, NaN], [0, 0]]].map(attempt);
assert.equal(results[0], 'TypeError: heights[1] must be an array of 2 numbers; got [0]');
assert.equal(results[1], 'RangeError: expected a rectangular grid at least 2 by 2');
assert.equal(results[2], 'RangeError: expected a rectangular grid at least 2 by 2');
assert.equal(results[3], 'RangeError: heights[0][1] must be a finite number; got NaN');
for (const line of results) console.log(line);
```
**Out[9]=**
```text
TypeError: heights[1] must be an array of 2 numbers; got [0]
RangeError: expected a rectangular grid at least 2 by 2
RangeError: expected a rectangular grid at least 2 by 2
RangeError: heights[0][1] must be a finite number; got NaN
```

`heightfield` copies the surface options without validation, so an option that a triangle cannot use fails only in the attach call.

**In[10]:=**
```ts
const parts = heightfield([[0, 0], [0, 0]], { fixInternalEdges: true });
assert.equal(parts.length, 2);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
let message = 'accepted';
try {
  addColliders(world, ground, parts);
} catch (e) {
  message = e.name + ': ' + e.message;
}
assert.equal(message, 'RangeError: fixInternalEdges needs a box, rectangle, polygon or convex polyhedron');
console.log(message);
```
**Out[10]=**
```text
RangeError: fixInternalEdges needs a box, rectangle, polygon or convex polyhedron
```

## See Also

See [`chain2d`](chain2d.md) for the 2-D polyline builder of the same module, [`triangleMesh`](triangleMesh.md) for the indexed builder that this function calls, [`addTriangleMesh`](addTriangleMesh.md) to attach an indexed triangle soup and keep its connectivity for vertex edits, and [`setTerrainGeometry`](setTerrainGeometry.md) to replace live terrain faces.

[`chain2d`](chain2d.md) · [`triangleMesh`](triangleMesh.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`setTerrainGeometry`](setTerrainGeometry.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L131)

<!-- END GENERATED -->
