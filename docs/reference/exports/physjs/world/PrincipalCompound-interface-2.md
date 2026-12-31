[PhysJS Reference](../../index.md) / [World](index.md) / PrincipalCompound

# PrincipalCompound

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:598`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L598)

**Usage**

```ts
principalCompound(world, descriptors)
```

`principalCompound(world, descriptors)` fits a centre-of-mass, principal-axis frame to a list of authored `ColliderDescriptor` parts, returning the body pose to pass to `addBody` and the re-expressed colliders to pass to `addColliders`.

## Import

```ts
import type { PrincipalCompound } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ position, rotation, colliders }`. `position` is the mass-weighted centre of the contributing solids in the authored frame, in metres, sliced to the world dimension. `rotation` is a unit quaternion `[w, x, y, z]` carrying the principal-axis orientation in 3-D, or the planar angle `[0]` in 2-D. Each entry of `colliders` is a copy of the input descriptor with its `offset` re-expressed in the compound frame; in 3-D its `rotation` is composed with the inverse principal quaternion.
- Every descriptor must carry a positive `density` in kg/m^3; it is required even when `massOverride` supplies the mass (the override then sets an effective density for the record) and even when the part sets `contributesMass: false`.
- In 2-D the planar fit only recentres: `rotation` is always `[0]`, collider rotations pass through unchanged, and every collider offset is translated by the removed centre-of-mass shift. In 3-D the compound inertia tensor is accumulated about the centre of mass from each part's intrinsic moments plus parallel-axis terms, then diagonalized with MathTS `eigSym3`; the returned quaternion carries the eigenvectors.
- Units are SI: offsets and positions in metres, masses in kg, moments of inertia in kg m^2. The `world` argument is read only for its dimensionality - the call creates no bodies or colliders. Feed `position` and `rotation` to `addBody`, then `colliders` to `addColliders`: the authored geometry is preserved and the body origin sits at the centre of mass with axes along the principal moments.
- Only descriptors with `contributesMass` not `false` enter the mass properties; such parts are carried through with their authored pose. Feed descriptors from `convexDecomposition`, `decomposePolygon`, `decomposeMesh` or `voxels` straight in.
- A compound without finite positive mass - an empty list, a list where every part sets `contributesMass: false`, or a `massModel: 'core'` part whose mass is zero - throws `RangeError: compound needs finite positive mass`.
- Attaching the unfitted descriptors directly to a dynamic body with `addColliders` throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false` unless the parts balance about the body origin, which is exactly the frame `principalCompound` restores.
- Repeated principal moments admit non-unique principal axes, so equivalent calls can return different orientations. Closely spaced eigenvalues behave the same way.

### TypeScript signatures

```ts
interface PrincipalCompound
```

## Public Members

<a id="member-position"></a>
- `readonly position: number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: number[]` — *Unverified: no doc comment*
<a id="member-colliders"></a>
- `readonly colliders: ColliderDescriptor[]` — *Unverified: no doc comment*

## Examples

Additional imports for these examples

```ts
import { addBody, addColliders, createWorld, getMass, principalCompound, roundedTriangle } from '@danielsimonjr/physjs';
```

### Basic Examples

Recentre a 2-D pair of unequal disks: the returned pose puts the origin at the centre of mass and the colliders measure from it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const shape = { type: 'circle', radius: 1 };
const frame = principalCompound(world, [
  { shape, density: 1, massOverride: 1, offset: [-1, 0] },
  { shape, density: 1, massOverride: 3, offset: [3, 0] },
]);
console.log(JSON.stringify(frame.position), JSON.stringify(frame.rotation));
console.log(JSON.stringify(frame.colliders.map((c) => c.offset)));
```
**Out[1]=**
```text
[2,0] [0]
[[-3,0],[1,0]]
```

A 3-D asymmetric compound: the position is the centre of mass and the rotation is a unit `[w, x, y, z]` quaternion.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const shape = { type: 'box', halfExtents: [0.5, 0.5, 0.5] };
const expected = [2 / 3, 2 / 3, 0];
const frame = principalCompound(world, [
  { shape, density: 1, massOverride: 1, offset: [2, 0, 0] },
  { shape, density: 1, massOverride: 2, offset: [0, 1, 0] },
]);
console.log(frame.position.every((x, i) => Math.abs(x - expected[i]) < 1e-12));
console.log(frame.rotation.length);
console.log(Math.abs(Math.hypot(...frame.rotation) - 1) < 1e-12);
```
**Out[2]=**
```text
true
4
true
```

### Scope

Parts with contributesMass: false (sensors, surfaces) ride along but shift no mass: the centre of mass stays where the two solids put it.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 1 };
const frame = principalCompound(world, [
  { shape: ball, density: 1, massOverride: 1, offset: [-1, 0] },
  { shape: ball, density: 1, massOverride: 1, offset: [1, 0] },
  { shape: ball, density: 1, offset: [5, 0], contributesMass: false },
]);
console.log(JSON.stringify(frame.position));
console.log(JSON.stringify(frame.colliders.map((c) => c.offset)));
```
**Out[3]=**
```text
[0,0]
[[-1,0],[1,0],[5,0]]
```

A single planar part is only recentred: rotation returns [0], the collider rotation passes through, and the offset absorbs the whole translation.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = principalCompound(world, [
  {
    shape: { type: 'rectangle', halfExtents: [1, 0.5] },
    density: 1,
    offset: [4, 2],
    rotation: [0.5],
  },
]);
console.log(JSON.stringify(frame.rotation));
console.log(JSON.stringify(frame.colliders[0].rotation));
console.log(JSON.stringify(frame.position), JSON.stringify(frame.colliders[0].offset));
```
**Out[4]=**
```text
[0]
[0.5]
[4,2] [0,0]
```

The 3-D re-expression is a rigid motion about the centre of mass, so each part keeps its distance from it.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const shape = { type: 'box', halfExtents: [0.5, 0.5, 0.5] };
const frame = principalCompound(world, [
  { shape, density: 1, massOverride: 1, offset: [2, 0, 0] },
  { shape, density: 1, massOverride: 2, offset: [0, 1, 0] },
]);
const radii = frame.colliders.map((c) => Math.hypot(...c.offset));
console.log([Math.sqrt(20 / 9), Math.sqrt(5 / 9)].every((r, i) => Math.abs(radii[i] - r) < 1e-12));
```
**Out[5]=**
```text
true
```

### Properties and Relations

The fitted pose round-trips: position and rotation go to addBody, colliders to addColliders, and the body carries the compound's total mass.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const shape = { type: 'circle', radius: 1 };
const parts = [
  { shape, density: 1, offset: [-1, 0] },
  { shape, density: 1, offset: [3, 0] },
];
const frame = principalCompound(world, parts);
const body = addBody(world, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
addColliders(world, body, frame.colliders);
console.log(Math.abs(getMass(world, body) - 2 * Math.PI) < 1e-9);
```
**Out[6]=**
```text
true
```

Attaching the same authored parts directly to a dynamic body fails the centre-of-mass balance that principalCompound exists to satisfy.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const shape = { type: 'circle', radius: 1 };
const parts = [
  { shape, density: 1, offset: [-1, 0] },
  { shape, density: 1, offset: [3, 0] },
];
const other = addBody(world, { type: 'dynamic' });
try {
  addColliders(world, other, parts);
} catch (e) {
  console.log(e.name + ': ' + e.message.split(';')[0]);
}
```
**Out[7]=**
```text
RangeError: compound centre of mass must be the body origin
```

### Possible Issues

An empty descriptor list carries no mass at all.

**In[8]:=**
```ts
try {
  principalCompound(createWorld({ dims: 2 }), []);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: compound needs finite positive mass
```

A massModel: 'core' rounded solid is a zero-mass surface: it alone cannot form a compound.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const shape = roundedTriangle([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 0.5);
try {
  principalCompound(world, [{ shape, density: 1, massModel: 'core' }]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: compound needs finite positive mass
```

## See Also

See [`addBody`](addBody.md) and [`addColliders`](addColliders.md) for materializing the returned pose and parts, [`convexDecomposition`](convexDecomposition.md), [`decomposePolygon`](decomposePolygon.md) and [`decomposeMesh`](decomposeMesh.md) for producing the descriptors, and [`addVoxelGrid`](addVoxelGrid.md) for an editable alternative to static voxel packing.

[`addBody`](addBody.md) · [`addColliders`](addColliders.md) · [`convexDecomposition`](../collision/convexDecomposition.md) · [`decomposePolygon`](../collision/decomposePolygon.md) · [`decomposeMesh`](../collision/decomposeMesh.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L598`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L598)

<!-- END GENERATED -->
