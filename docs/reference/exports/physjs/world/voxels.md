[PhysJS Reference](../../index.md) / [World](index.md) / voxels

# voxels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:197`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L197)

**Usage**

```ts
voxels(data, voxelSize, options?)
```

`voxels(data, voxelSize, options?)` packs a sparse voxel occupancy into plain solid collider descriptors: contiguous cells merge into one `rectangle` (2-D) or `box` (3-D) with metre half-extents and offset, returning the `ColliderDescriptor` array for scenario assets, `principalCompound` or `addColliders`.

## Import

```ts
import { voxels } from '@danielsimonjr/physjs';
```

## Details

- Pure call with no world: voxel indices are unitless lattice coordinates, while `voxelSize` and `origin` are metres. The grid dimension is the length of `voxelSize`, and only 2 and 3 are accepted (`RangeError: expected two or three voxel dimensions`). Descriptors carry `shape: { type: 'rectangle' | 'box', halfExtents }` and `offset`, both in metres, in the frame the caller uses the descriptors in (body-local when attached to a body).
- Each box has inclusive lower corner `min` and exclusive upper corner `max` in cell indices, with `halfExtents[k] = voxelSize[k] * (max[k] - min[k]) / 2` and `offset[k] = origin[k] + voxelSize[k] * (min[k] + max[k]) / 2`. Boxes come in lexicographic order of their lower corner, so each descriptor is centred on its cells.
- `data` takes three forms: an array of index rows, each exactly `dims` numbers (`TypeError: voxel index must be an array of <n> numbers` otherwise); a packed `Int32Array` of coordinate tuples, used as integers, whose length must be a multiple of `dims` (`RangeError: incomplete voxel coordinate tuple`); or a packed `Float32Array`/`Float64Array` of sample points relative to the grid origin, where each coordinate lands in the cell `Math.floor(x / voxelSize[k])`. Any other value throws `TypeError: expected voxel index rows or packed voxel data`.
- Row components must be finite integers in the signed 32-bit range: a fractional, `NaN` or out-of-range component throws `RangeError: voxel indices must be signed 32-bit integers`, and a non-finite or wrong-rule value is rejected first (`RangeError: voxel index[k] must be a finite number; got <v>`).
- Duplicate cells count once. Packing grows rectangular runs in X, then Y, then Z, so every occupied cell belongs to exactly one box, face-adjacent cells merge into one collider with larger half-extents, and a distant outlier produces its own box with no gap geometry in between.
- `options` sets cell zero through `origin` (metres, default the zero vector) and shares the `VoxelSettings` surface with `addVoxelGrid`; `density` defaults to 1, and the effective settings spread into every descriptor. An unknown key throws `TypeError: voxel options has no field "<key>"` listing the accepted fields.
- The geometry is validated before return: a half-extent or offset that is not finite throws `RangeError: voxel bounds cannot be represented in metres` (for example a cell at grid index 1e9 with 1e300 m cells, whose offset overflows). A single cell with 1e308 m cells still yields finite half-extents of 5e+307 and is emitted.
- Companions: `addVoxelGrid` attaches the same layout as an editable, mass-contributing grid with shared-face filtering, `setVoxel` and `setVoxels` edit its occupancy, `getVoxelGrid` returns the canonical cell rows that `voxels` also consumes, and `principalCompound` or `addColliders` turn the returned descriptors into a mass frame or live colliders.

### TypeScript signatures

```ts
function voxels(data: VoxelData, voxelSize: NumericInput, options?: VoxelOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, createWorld, getColliderPose, getVoxelColliders, getVoxelGrid, voxels } from '@danielsimonjr/physjs';
```

### Basic Examples

Two face-adjacent 2-D cells pack into one rectangle: the box spans grid indices 0 and 1 on x, the half-extents are 1 m by 0.5 m, and the centre sits at grid index 1.

**In[1]:=**
```ts
const solids = voxels([[0, 0], [1, 0]], [1, 1], { density: 3 });
console.log(solids.length);
console.log(JSON.stringify(solids[0]));
```
**Out[1]=**
```text
1
{"density":3,"shape":{"type":"rectangle","halfExtents":[1,0.5]},"offset":[1,0.5]}
```

A 3-D L of three cells packs into two boxes: the x-run of two cells at rest height merges into one box, and the cell stacked above gets its own. The omitted `options` leaves the default `density: 1` in every descriptor.

**In[2]:=**
```ts
const solids = voxels([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [1, 1, 1]);
console.log(solids.length);
for (const box of solids) console.log(JSON.stringify(box));
```
**Out[2]=**
```text
2
{"density":1,"shape":{"type":"box","halfExtents":[1,0.5,0.5]},"offset":[1,0.5,0.5]}
{"density":1,"shape":{"type":"box","halfExtents":[0.5,0.5,0.5]},"offset":[0.5,1.5,0.5]}
```

### Scope

Packed `Float32Array` samples are interpreted relative to the grid origin: each coordinate floors by the cell size, so (-0.15, 0.45) is grid index [-1, 0], the second sample is [0, 0], and the neighbors merge into one rectangle.

**In[3]:=**
```ts
const samples = new Float32Array([-0.15, 0.45, 0.3, 0.25]);
const solids = voxels(samples, [1, 1]);
console.log(solids.length);
console.log(JSON.stringify(solids[0]));
```
**Out[3]=**
```text
1
{"density":1,"shape":{"type":"rectangle","halfExtents":[1,0.5]},"offset":[0,0.5]}
```

Duplicate rows count once, cells sort lexicographically, and an isolated cell at [2, 2] gets its own box with no gap geometry spanning the empty region between.

**In[4]:=**
```ts
const solids = voxels([[1, 0], [0, 0], [1, 0], [2, 2]], [1, 1]);
console.log(solids.length);
for (const box of solids) console.log(JSON.stringify(box));
```
**Out[4]=**
```text
2
{"density":1,"shape":{"type":"rectangle","halfExtents":[1,0.5]},"offset":[1,0.5]}
{"density":1,"shape":{"type":"rectangle","halfExtents":[0.5,0.5]},"offset":[2.5,2.5]}
```

### Properties and Relations

The same packing drives both APIs: `addVoxelGrid` attaches two colliders for the 3-D L, `getColliderPose` reports the second box in metres, and rebuilding `voxels` from the record's canonical cells reproduces the same boxes.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0, 0], [1, 0, 0], [0, 1, 0]], [1, 1, 1]);
const handles = getVoxelColliders(world, grid);
const pose = getColliderPose(world, handles[1]);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const rebuilt = voxels(getVoxelGrid(world, grid).cells, [1, 1, 1]);
console.log(
  JSON.stringify({
    count: handles.length,
    shape: pose.shape,
    position: r(pose.position),
    rebuiltOffset: rebuilt[1].offset,
  })
);
```
**Out[5]=**
```text
{"count":2,"shape":{"type":"box","halfExtents":[0.5,0.5,0.5]},"position":[0.5,1.5,0.5],"rebuiltOffset":[0.5,1.5,0.5]}
```

Options flow into each descriptor and `origin` shifts cell zero: cells of 0.5 m by 2 m merge the pair into one box whose centre sits 10.5 m along x at half-height 1 m in the 2 m cells.

**In[6]:=**
```ts
const solids = voxels([[0, 0], [1, 0]], [0.5, 2], { friction: 0.5, density: 2, origin: [10, 0] });
console.log(JSON.stringify(solids[0]));
```
**Out[6]=**
```text
{"friction":0.5,"density":2,"shape":{"type":"rectangle","halfExtents":[0.5,1]},"offset":[10.5,1]}
```

### Possible Issues

Every input check throws before any geometry is built: the dimension count, the per-axis positive cell size, fractional indices, wrong-length rows and packed tuples that stop mid-coordinate.

**In[7]:=**
```ts
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => voxels([[0, 0]], [1, 1, 1, 1]));
attempt(() => voxels([[0, 0]], [1, 0]));
attempt(() => voxels([[0.2, 0]], [1, 1]));
attempt(() => voxels([[0, 0, 0]], [1, 1]));
attempt(() => voxels(new Int32Array([0, 0, 0]), [1, 1]));
```
**Out[7]=**
```text
RangeError: expected two or three voxel dimensions
RangeError: voxelSize[1] must be a finite number > 0; got 0
RangeError: voxel indices must be signed 32-bit integers
TypeError: voxel index must be an array of 2 numbers; got [0,0,0]
RangeError: incomplete voxel coordinate tuple
```

Values that cannot become finite geometry throw: a non-finite sample, a foreign data shape, and a cell whose metre offset overflows double precision - while a single cell with 1e308 m cells still emits a finite descriptor.

**In[8]:=**
```ts
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => voxels(new Float64Array([0, NaN]), [1, 1]));
attempt(() => voxels({ rows: [[0, 0]] }, [1, 1]));
attempt(() => voxels([[1000000000, 0]], [1e300, 1]));
console.log(JSON.stringify(voxels([[0, 0]], [1e308, 1e308])[0]));
```
**Out[8]=**
```text
RangeError: voxel index[1] must be a finite number; got NaN
TypeError: expected voxel index rows or packed voxel data
RangeError: voxel bounds cannot be represented in metres
{"density":1,"shape":{"type":"rectangle","halfExtents":[5e+307,5e+307]},"offset":[5e+307,5e+307]}
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for the editable, mass-contributing alternative, [`getVoxelGrid`](getVoxelGrid.md) for the occupancy records `voxels` consumes, [`setVoxel`](setVoxel.md) and [`setVoxels`](setVoxels.md) for occupancy edits, [`addColliders`](addColliders.md) for attaching the descriptors to a body, and [`principalCompound`](principalCompound.md) for the mass frame they define.

[`addVoxelGrid`](addVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`addColliders`](addColliders.md) · [`principalCompound`](principalCompound.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L197`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L197)

<!-- END GENERATED -->
