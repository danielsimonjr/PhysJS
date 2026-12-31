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

- `heights` lists rows from z = 0 upward: `heights[z][x]` is the height in metres above `origin` at column `x`, row `z`. The vertex at `(x, z)` is `[origin[0] + x * spacing[0], origin[1] + heights[z][x], origin[2] + z * spacing[1]]` in body coordinates, so columns run along +x, rows along +z and heights displace along +y. Rows and individual heights are accepted as plain arrays or typed arrays; every number must be finite.
- The grid needs at least 2 rows of at least 2 heights, and every row is read against the length of `heights[0]` (a longer trailing row throws). An `r`-row by `c`-column grid produces `2 * (r - 1) * (c - 1)` descriptors (minimum 2), wound `(i - c - 1, i - 1, i)` then `(i - c - 1, i, i - c)` per cell, so on a flat plane both windings give a +y normal.
- Each descriptor stores its triangle centred on the face centroid: `shape.vertices` are relative to `offset` (the vertex mean in body coordinates), with `density: 1` and `contributesMass: false`, so a heightfield never changes its body's mass or inertia.
- `options` besides `origin` and `spacing` form a `SurfaceOptions` object copied onto every face: Coulomb friction, restitution, contact combine rules, rolling/spinning resistance, `contactSkin`, `sensor` and `enabled` flags, contact-event thresholds, collision groups and hooks, and collider-local `surfaceVelocity` (m/s). `origin` defaults to `[0, 0, 0]` and `spacing` to `[1, 1]`.
- Errors, in check order: a wrong-length or non-finite `origin` throws naming `origin` (a `TypeError` for shape, a `RangeError` for a value), a non-finite or non-positive `spacing` component throws `spacing[k] must be ...` with `RangeError`, and then the grid check throws `RangeError: expected a rectangular grid at least 2 by 2` for a non-array, too-small or point-valued `heights`. A ragged or wrong-length row throws naming the row (`heights[z]`), and a non-finite height throws `heights[z][x] must be a finite number; got ...`.
- Internally the call is a plain `triangleMesh` build over the generated vertices and indices, so every face behaves exactly like one attached through an indexed triangle mesh: two-sided, and with no vertex welding across faces. Companion pieces: `chain2d` (the 2-D builder of the same module) and `setTerrainGeometry` (regenerate live terrain faces in place after attach).

### TypeScript signatures

```ts
function heightfield(heights: readonly NumericInput[], options?: HeightfieldOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import { heightfield, triangleMesh, addColliders, addBody, createWorld, raycast } from '@danielsimonjr/physjs';
```

### Basic Examples

A 2x2 grid of heights yields two triangle descriptors, each stored centred on its face centroid.

**In[1]:=**
```ts
const parts = heightfield([[0, 3], [3, 0]], { spacing: [3, 3] });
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
console.log(JSON.stringify(normals));
```
**Out[5]=**
```text
[[0,1,0],[0,1,0],[0,1,0],[0,1,0]]
```

Attached as a static body's colliders, the surface raycasts like the mesh it came from: a slope of 2 up over 1 reflects with the 2/sqrt(5) normal.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const faces = heightfield([[0, 1, 2], [0, 1, 2]], { origin: [-2, 1, -1], spacing: [2, 2], friction: 0.4 });
const handles = addColliders(world, addBody(world, { type: 'static' }), faces);
const hit = raycast(world, [1, 4, 0.25], [0, -1, 0]);
const n = hit.normal.map((x) => Math.round(x * Math.sqrt(5) * 1e9) / 1e9);
console.log(JSON.stringify([hit.collider === handles[2], hit.distance, n]));
```
**Out[6]=**
```text
[true,1.5,[-1,2,0]]
```

### Possible Issues

`origin` and `spacing` are checked first: wrong values reject with messages naming the option field and index.

**In[7]:=**
```ts
const attempt = (heights, options) => {
  try {
    heightfield(heights, options);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0], [0, 0]], { spacing: [1, -1] });
attempt([[0, 0], [0, 0]], { origin: [0, Infinity, 0] });
```
**Out[7]=**
```text
RangeError: spacing[1] must be a finite number > 0; got -1
RangeError: origin[1] must be a finite number; got Infinity
```

The grid itself must be rectangular and at least 2 by 2, with finite heights: every shape problem rejects before any face is built.

**In[8]:=**
```ts
const attempt = (heights) => {
  try {
    heightfield(heights);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0], [0]]);
attempt([0, 0]);
attempt([[0, 0]]);
attempt([[0, NaN], [0, 0]]);
```
**Out[8]=**
```text
TypeError: heights[1] must be an array of 2 numbers; got [0]
RangeError: expected a rectangular grid at least 2 by 2
RangeError: expected a rectangular grid at least 2 by 2
RangeError: heights[0][1] must be a finite number; got NaN
```

## See Also

See [`chain2d`](chain2d.md) for the 2-D polyline builder of the same module and [`addTriangleMesh`](addTriangleMesh.md) to attach an indexed triangle soup and keep its connectivity for vertex edits.

[`chain2d`](chain2d.md) · [`addTriangleMesh`](addTriangleMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/terrain.ts#L131)

<!-- END GENERATED -->
