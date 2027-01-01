[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioVoxelGrid

# ScenarioVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:116`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/scenario.ts#L116)

**Usage**

```ts
interface ScenarioVoxelGrid
```

`interface ScenarioVoxelGrid` describes one voxel grid of a scenario asset. Each instance of the asset gets its own grid.

## Import

```ts
import type { ScenarioVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- `id` names the grid in its asset. `cells` holds cell indices, and `voxelSize` is the size of one cell in metres for each axis.
- `neighbors` lists the IDs of adjacent grids on the same instance. The list cannot have duplicates.
- The other fields are those of [`VoxelOptions`](../world/VoxelOptions.md). `createScenario` passes them to `addVoxelGrid`.
- The type accepts `userMaterialId`, but `createScenario` and `loadScenario` throw a `TypeError` when a grid has it, because `addVoxelGrid` does not support it.

### TypeScript signatures

```ts
interface ScenarioVoxelGrid
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — Name of the grid, unique in the asset.
<a id="member-cells"></a>
- `readonly cells: readonly NumericInput[]` — Cell indices, one row for each occupied cell.
<a id="member-voxelsize"></a>
- `readonly voxelSize: NumericInput` — Size of one cell in metres, with one value for each axis.
<a id="member-neighbors"></a>
- `readonly neighbors?: readonly string[]` — Adjacent grids on the same instance. Coupling is bidirectional.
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
- `readonly userMaterialId?: number` — Not supported here at run time. The type gets this field from `ColliderDescriptor`, but `createScenario` and `loadScenario` throw a `TypeError` when it is present.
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
import { createScenario, getScenarioVoxelGrid, getVoxelGrid } from '@danielsimonjr/physjs';
```

### Basic Examples

Put a grid with 2 cells in an asset and read it from the instance.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2 },
  assets: [
    {
      id: 'tile',
      body: { type: 'static' },
      voxelGrids: [{ id: 'floor', cells: [[0, 0], [1, 0]], voxelSize: [1, 1] }],
    },
  ],
  instances: [{ id: 'a', asset: 'tile' }],
});
const cells = getVoxelGrid(scene.world, getScenarioVoxelGrid(scene, 'a', 'floor'))?.cells;
assert.deepEqual(cells, [[0, 0], [1, 0]]);
console.log(cells);
```
**Out[1]=**
```text
[[0,0],[1,0]]
```

### Scope

Collider settings are fields of the grid. The friction of the loaded grid is 0.9.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2 },
  assets: [
    {
      id: 'tile',
      body: { type: 'static' },
      voxelGrids: [{ id: 'floor', cells: [[0, 0], [1, 0]], voxelSize: [1, 1], friction: 0.9 }],
    },
  ],
  instances: [{ id: 'a', asset: 'tile' }],
});
const friction = getVoxelGrid(scene.world, getScenarioVoxelGrid(scene, 'a', 'floor'))?.settings.friction;
assert.equal(friction, 0.9);
console.log(friction);
```
**Out[2]=**
```text
0.9
```

### Properties and Relations

Each instance has its own grid. The scene with 2 instances has 2 different handles.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2 },
  assets: [
    {
      id: 'tile',
      body: { type: 'static' },
      voxelGrids: [{ id: 'floor', cells: [[0, 0], [1, 0]], voxelSize: [1, 1] }],
    },
  ],
  instances: [
    { id: 'a', asset: 'tile' },
    { id: 'b', asset: 'tile', position: [0, 4] },
  ],
});
const handles = ['a', 'b'].map((id) => getScenarioVoxelGrid(scene, id, 'floor'));
const count = new Set(handles).size;
assert.equal(count, 2);
console.log(count);
```
**Out[3]=**
```text
2
```

### Possible Issues

`userMaterialId` passes the type check, but the scenario does not load.

**In[4]:=**
```ts
const expected = { name: 'TypeError', message: /^voxel options has no field "userMaterialId"/ };
assert.throws(() => {
  createScenario({
    version: 1,
    world: { dims: 2 },
    assets: [
      {
        id: 'tile',
        body: { type: 'static' },
        voxelGrids: [{ id: 'floor', cells: [[0, 0], [1, 0]], voxelSize: [1, 1], userMaterialId: 7 }],
      },
    ],
    instances: [{ id: 'a', asset: 'tile' }],
  });
}, expected);
console.log('createScenario throws a TypeError');
```
**Out[4]=**
```text
createScenario throws a TypeError
```

## See Also

See [`createScenario`](createScenario.md) and [`loadScenario`](loadScenario.md), [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) for the handle, and [`VoxelOptions`](../world/VoxelOptions.md) for the settings.

[`createScenario`](createScenario.md) · [`loadScenario`](loadScenario.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`VoxelOptions`](../world/VoxelOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L116`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/scenario.ts#L116)

<!-- END GENERATED -->
