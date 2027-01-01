[PhysJS Reference](../../index.md) / [World](index.md) / VoxelOptions

# VoxelOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/voxels.ts#L27)

**Usage**

```ts
interface VoxelOptions
```

`interface VoxelOptions` holds the optional settings for the colliders that `voxels` and `addVoxelGrid` make: the grid origin, the material and the contact filters.

## Import

```ts
import type { VoxelOptions } from '@danielsimonjr/physjs';
```

## Details

- All fields are optional. `origin` is the lower corner of cell zero in metres, and its default is zero on each axis. The default `density` is 1.
- The settings apply to each box of the grid. One grid cannot have a different material for each cell.
- The type accepts `userMaterialId`, but the functions do not. `voxels` and `addVoxelGrid` throw a `TypeError` when the object has this key, also with the value `undefined`.
- To set a material ID, call `voxels` without it and add `userMaterialId` to each descriptor. Then call `addColliders`. These colliders are not an editable voxel grid.

### TypeScript signatures

```ts
interface VoxelOptions
```

## Public Members

<a id="member-origin"></a>
- `readonly origin?: NumericInput` — Lower corner of cell zero in body-local metres.
<a id="member-friction"></a>
- `readonly friction?: number` — Coulomb friction coefficient, >= 0. Defaults to `MATERIAL_FIELDS.friction`.
<a id="member-rollingresistance"></a>
- `readonly rollingResistance?: number` — Dimensionless rolling resistance using the larger contact radius. Includes twist in 3D.
<a id="member-rollingfriction"></a>
- `readonly rollingFriction?: number` — Maximum rolling angular impulse per unit normal impulse, metres.
<a id="member-spinningfriction"></a>
- `readonly spinningFriction?: number` — Maximum twisting angular impulse per unit normal impulse, metres.
<a id="member-restitution"></a>
- `readonly restitution?: number` — Restitution from 0 to 1. Defaults to `MATERIAL_FIELDS.restitution`.
<a id="member-youngmodulus"></a>
- `readonly youngModulus?: number` — Young's modulus (Pa) for per-collider Chrono Smooth Contact (SMC). Infinity or omitted is rigid.
<a id="member-poissonratio"></a>
- `readonly poissonRatio?: number` — Poisson's ratio in [0, 0.5) for SMC contact compliance. Defaults to 0.3 when SMC is active.
<a id="member-adhesion"></a>
- `readonly adhesion?: number` — Adhesive load (N for 'constant' model) or work of adhesion (J/m^2 for 'dmt' model), >= 0.
<a id="member-density"></a>
- `readonly density?: number` — Mass per unit volume, kg/m^3, > 0.
<a id="member-contributesmass"></a>
- `readonly contributesMass?: boolean` — Include mass and inertia even while disabled. Defaults to true.
<a id="member-surfacevelocity"></a>
- `readonly surfaceVelocity?: NumericInput` — Velocity of the surface in collider-local coordinates, m/s. Only tangential motion drives contact.
<a id="member-combine"></a>
- `readonly combine?: Partial<Readonly<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution" | "youngModulus" | "poissonRatio" | "adhesion", "geometricMean" | "average" | "min" | "multiply" | "max">>>` — Optional combination rule per coefficient.
<a id="member-usermaterialid"></a>
- `readonly userMaterialId?: number` — Not supported here at run time. The type gets this field from `ColliderDescriptor`, but `voxels` and `addVoxelGrid` throw a `TypeError` when it is present.
<a id="member-contactskin"></a>
- `readonly contactSkin?: number` — Outward distance in metres added to physical contacts only. Defaults to zero.
<a id="member-sensor"></a>
- `readonly sensor?: boolean` — Request sensor events instead of force-producing contacts. Defaults to false.
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Include in queries, contacts and overlap events. Defaults to true.
<a id="member-activecollisiontypes"></a>
- `readonly activeCollisionTypes?: number` — Bitwise OR of ActiveCollisionTypes. If either collider sets this field, the pair is detected when either mask accepts the two attached body types. The implicit peer mask in this mode is ActiveCollisionTypes.DEFAULT.
<a id="member-activeevents"></a>
- `readonly activeEvents?: number` — Bitwise OR of ActiveEvents. If either side sets this field, collision transitions require a subscription. Hit-speed reporting is independent.
<a id="member-activehooks"></a>
- `readonly activeHooks?: number` — Bitwise OR of ActiveHooks. Defaults to no pair filter callbacks.
<a id="member-collisiongroups"></a>
- `readonly collisionGroups?: InteractionGroups` — Detection stage. Defaults to all bits set.
<a id="member-solvergroups"></a>
- `readonly solverGroups?: InteractionGroups` — Impulse stage. Defaults to all bits set.
<a id="member-contactforcethreshold"></a>
- `readonly contactForceThreshold?: number` — Force threshold (N). Defaults to zero with CONTACT_FORCE_EVENTS. Otherwise omit to opt out.
<a id="member-hitspeedthreshold"></a>
- `readonly hitSpeedThreshold?: number` — Report impacts faster than this approach speed (m/s). Omit to opt out.

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addColliders, addVoxelGrid, createWorld, getCollider, getVoxelGrid, voxels } from '@danielsimonjr/physjs';
```

### Basic Examples

Set the density and the friction of 2 adjacent cells. They become 1 box with both settings.

**In[1]:=**
```ts
const boxes = voxels([[0, 0], [1, 0]], [1, 1], { density: 2, friction: 0.8 });
const values = [boxes.length, boxes[0]?.density, boxes[0]?.friction];
assert.deepEqual(values, [1, 2, 0.8]);
console.log(values);
```
**Out[1]=**
```text
[1,2,0.8]
```

### Scope

`origin` moves the grid. The cell `[0, 0]` of 1 m has its centre at (10.5, 0.5) m.

**In[2]:=**
```ts
const boxes = voxels([[0, 0]], [1, 1], { origin: [10, 0] });
const offset = boxes[0]?.offset;
assert.deepEqual(offset, [10.5, 0.5]);
console.log(offset);
```
**Out[2]=**
```text
[10.5,0.5]
```

### Properties and Relations

`addVoxelGrid` keeps the settings in the grid record. The record has the density 2 and the restitution 0.5.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const id = addVoxelGrid(world, body, [[0, 0]], [1, 1], { density: 2, restitution: 0.5 });
const settings = getVoxelGrid(world, id)?.settings;
const values = [settings?.density, settings?.restitution];
assert.deepEqual(values, [2, 0.5]);
console.log(values);
```
**Out[3]=**
```text
[2,0.5]
```

### Possible Issues

`userMaterialId` passes the type check, but both functions throw a `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const options = { userMaterialId: 7 };
const expected = { name: 'TypeError', message: /^voxel options has no field "userMaterialId"/ };
assert.throws(() => voxels([[0, 0]], [1, 1], options), expected);
assert.throws(() => addVoxelGrid(world, body, [[0, 0]], [1, 1], options), expected);
console.log('both calls throw a TypeError');
```
**Out[4]=**
```text
both calls throw a TypeError
```

Add the material ID to the descriptors of `voxels` instead. The collider then has the ID 7.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const boxes = voxels([[0, 0]], [1, 1]).map((box) => ({ ...box, userMaterialId: 7 }));
const ids = addColliders(world, body, boxes).map((c) => getCollider(world, c)?.userMaterialId);
assert.deepEqual(ids, [7]);
console.log(ids);
```
**Out[5]=**
```text
[7]
```

## See Also

See [`voxels`](voxels.md) for descriptors, [`addVoxelGrid`](addVoxelGrid.md) for an editable grid, [`setVoxelGridSettings`](setVoxelGridSettings.md) to change the settings, and [`addColliders`](addColliders.md).

[`voxels`](voxels.md) · [`addVoxelGrid`](addVoxelGrid.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`addColliders`](addColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/voxels.ts#L27)

<!-- END GENERATED -->
