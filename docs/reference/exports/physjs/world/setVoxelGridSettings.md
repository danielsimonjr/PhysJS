[PhysJS Reference](../../index.md) / [World](index.md) / setVoxelGridSettings

# setVoxelGridSettings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:540`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L540)

**Usage**

```ts
setVoxelGridSettings(world, id, patch)
```

`setVoxelGridSettings(world, id, patch)` merges `patch` into the shared material and interaction settings of a live voxel grid, validates the merged settings exactly like an [`addCollider`](addCollider.md) descriptor, and rebuilds every packed collider of the grid from the merged settings before the call returns. The call returns `undefined`.

## Import

```ts
import { setVoxelGridSettings } from '@danielsimonjr/physjs';
```

## Details

- `patch` is merged over the grid's stored settings before validation: a field the patch omits keeps its stored value, and the merged settings (not just the patch) are validated and stored, so [`getVoxelGrid`](getVoxelGrid.md)`(...).settings` reflects the patch. The stored settings always carry `density` (it defaults to `1` at grid creation). An empty `{}` patch revalidates and repacks without changing values.
- Field rules, from the material catalog and the collider validation rules: `friction` (default 0.5) and `restitution` (default 0) are dimensionless, `friction` >= 0 and `restitution` from 0 to 1; `rollingResistance`, `rollingFriction` and `spinningFriction` (all default 0) are dimensionless and >= 0; `density` must be > 0 and is in kg/m3 (per unit area in a 2-D world); `contactSkin` is a widening distance in metres and must be >= 0, with an overflow check on the pair sum of two skins; `surfaceVelocity` is one finite component per world axis in m/s (a 2-D world takes 2 components); `enabled`, `sensor` and `contributesMass` are booleans; `activeCollisionTypes`, `activeEvents` and `activeHooks` are integer masks from the `ActiveCollisionTypes`, `ActiveEvents` and `ActiveHooks` catalogs; `collisionGroups` and `solverGroups` take `{membership, filter}` masks of unsigned 32-bit integers (omitted bits read as all set); `hitSpeedThreshold` (m/s) and `contactForceThreshold` (N) must be >= 0; `combine` overrides the per-material combination rules.
- A non-object `patch` throws `TypeError: voxel settings must be an object; got null`. An unknown field throws `TypeError: voxel settings has no field "<key>"; known fields: friction, rollingResistance, rollingFriction, spinningFriction, restitution, density, contributesMass, contactSkin, combine, surfaceVelocity, enabled, sensor, activeCollisionTypes, activeEvents, activeHooks, collisionGroups, solverGroups, hitSpeedThreshold, contactForceThreshold`. The per-collider descriptor fields (`shape`, `offset`, `rotation`, `fixInternalEdges`, `massModel`, `massOverride`, `oneSided`, `cornerPolicy`, `ghostBefore`, `ghostAfter`) are not in the allowed set: a grid shares one material and interaction profile across all cells, and per-collider pose and mass data stay per-collider.
- The merged settings validate exactly like an `addCollider` descriptor: an out-of-rule value throws the rule's `RangeError` (`friction must be a finite number >= 0; got -1`, `restitution must be a number from 0 to 1; got 2`, `density must be a finite number > 0; got 0`), a non-boolean flag throws `TypeError: sensor must be boolean`, a shapeless template with no finite mass integral throws `RangeError: a surface collider cannot contribute mass`, and a mask with bits outside its catalog values throws `RangeError: activeCollisionTypes contains an invalid mask`. An empty grid still validates: the merged settings are checked against a one-cell template before the grid gains a cell. Every rejection is atomic - the world is unchanged, so `checksum` is identical before and after a failed call.
- On success the repack rebuilds every packed collider from the merged settings before the call returns, so each current cell's collider read through [`getVoxelColliders`](getVoxelColliders.md) and `getCollider` carries the patch immediately, and every future occupancy edit ([`setVoxel`](setVoxel.md), [`setVoxels`](setVoxels.md)) inherits it. A surviving box keeps its collider handle, so packing, ownership ([`getParentVoxelGrid`](getParentVoxelGrid.md)) and cached contact state survive a settings-only patch; contact bodies retire cached impulses when the patch changes contact behavior.
- For coupled grids the repack re-checks the interaction fields against each peer across both [`combineVoxelStates`](combineVoxelStates.md) lattice links and [`linkVoxelSurfaces`](linkVoxelSurfaces.md) surface links: `enabled`, `sensor`, `activeCollisionTypes`, `contactSkin`, `collisionGroups` and `solverGroups` must match the peer's stored settings (a group mask member left unset reads as all bits set; the mask comparison is strict, so an unset mask counts as a different value from an explicit one). The check runs for any edit to a joined pair, including occupancy edits. A desynchronizing patch throws `RangeError: neighboring voxels require matching interaction settings` and rolls back: both members of a joined pair must change together, so patch each member with identical interaction values, or separate the grids with [`separateVoxelStates`](separateVoxelStates.md) first. `density`, the material coefficients and the event thresholds are exempt and may differ between neighbors.
- Mass: on an automatic-mass dynamic body each occupied cell contributes `density` times its cell volume (area in 2-D), so a density patch rescales the body mass in place; with `contributesMass: false` or an explicit body mass the patch only rewrites the colliders.
- Companions: [`addVoxelGrid`](addVoxelGrid.md) sets the initial settings through its `VoxelOptions` argument, [`getVoxelGrid`](getVoxelGrid.md) returns an independent copy of the merged settings, `getCollider` reads a packed collider, and the per-collider setters (`setColliderMaterial`, `setDensity`, `setActiveEvents`, `removeCollider`, `setColliderShape`, ...) reject packed colliders with `RangeError: edit the parent voxel grid instead of its packed collider` - route the edit through this function, using the grid handle from `getParentVoxelGrid`. [`removeVoxelGrid`](removeVoxelGrid.md) retires the grid; a handle to a removed grid throws `RangeError: voxel grid handle is not live in this world`.

### TypeScript signatures

```ts
function setVoxelGridSettings(world: World, id: VoxelGridHandle, patch: Partial<VoxelSettings>): void
```

## Examples

Additional imports for these examples

```ts
import { ActiveCollisionTypes, ActiveEvents, addBody, addCollider, addVoxelGrid, checksum, combineVoxelStates, createWorld, findContacts, getCollider, getMass, getParentVoxelGrid, getVoxelColliders, getVoxelGrid, removeVoxelGrid, setColliderMaterial, setActiveEvents, setVoxel, setVoxelGridSettings } from '@danielsimonjr/physjs';
```

### Basic Examples

Patch one material field: every packed collider of the grid picks up the new friction immediately, while fields the patch omits keep their values.

**In[1]:=**
```ts
const w = createWorld({ dims: 2 });
const id = addVoxelGrid(w, addBody(w, { type: 'static' }), [[0, 0], [2, 0]], [1, 1], { friction: 0.7, restitution: 0.2 });
console.log(getVoxelColliders(w, id).length);
setVoxelGridSettings(w, id, { friction: 0.9 });
console.log(getVoxelColliders(w, id).map((h) => {
  const c = getCollider(w, h);
  return [c.friction, c.restitution, c.density].join(',');
}).join(' '));
```
**Out[1]=**
```text
2
0.9,0.2,1 0.9,0.2,1
```

A density patch rescales an automatic-mass dynamic body: each occupied cell contributes density times its cell volume (cell area in a 2-D world).

**In[2]:=**
```ts
const w = createWorld({ dims: 2 });
const b = addBody(w, { type: 'dynamic' });
const id = addVoxelGrid(w, b, [[0, 0]], [1, 1], { origin: [-0.5, -0.5], density: 2 });
console.log(getMass(w, b));
setVoxelGridSettings(w, id, { density: 4 });
console.log(getMass(w, b));
```
**Out[2]=**
```text
2
4
```

Convert a grid to sensors: the patch rewrites the colliders in place, so solid contacts become sensor overlaps without rebuilding the geometry.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const floor = addBody(w, { type: 'static', position: [8, 10], rotation: [Math.PI / 2] });
const grid = addVoxelGrid(w, floor, [[0, -2], [0, -1], [1, -1]], [1, 1]);
const ball = { type: 'circle', radius: 0.25 };
const b = addBody(w, { type: 'dynamic', position: [7.77, 10.95] });
addCollider(w, b, { shape: ball, density: 1 });
console.log(findContacts(w).length);
setVoxelGridSettings(w, grid, { sensor: true });
console.log(findContacts(w).length);
```
**Out[3]=**
```text
1
2
```

### Scope

The patch is partial: it merges over the stored settings, so restitution survives a friction-only patch and an interaction field the patch never set stays unset.

**In[4]:=**
```ts
const w = createWorld({ dims: 2 });
const id = addVoxelGrid(w, addBody(w, { type: 'static' }), [[0, 0]], [1, 1], { friction: 0.6, restitution: 0.2 });
setVoxelGridSettings(w, id, { friction: 0.9 });
const s = getVoxelGrid(w, id).settings;
console.log(s.friction, s.restitution, s.density, s.sensor === undefined);
```
**Out[4]=**
```text
0.9 0.2 1 true
```

Future cells inherit the merged settings: a cell filled after the patch gets the patched friction from its first collider.

**In[5]:=**
```ts
const w = createWorld({ dims: 2 });
const id = addVoxelGrid(w, addBody(w, { type: 'static' }), [[0, 0]], [1, 1], { friction: 0.6 });
setVoxelGridSettings(w, id, { friction: 0.9 });
setVoxel(w, id, [2, 0], true);
console.log(getVoxelColliders(w, id).length, getCollider(w, getVoxelColliders(w, id)[1]).friction);
```
**Out[5]=**
```text
2 0.9
```

### Properties and Relations

Interaction fields must match on a coupled pair, and `setVoxelGridSettings` is the route that brings a grid into agreement before `combineVoxelStates` (or to keep it in agreement after).

**In[6]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0]], [1, 1], { activeCollisionTypes: ActiveCollisionTypes.KINEMATIC_FIXED });
const b = addVoxelGrid(w, body, [[1, 0]], [1, 1], { activeCollisionTypes: ActiveCollisionTypes.NONE });
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => combineVoxelStates(w, a, b));
setVoxelGridSettings(w, b, { activeCollisionTypes: ActiveCollisionTypes.KINEMATIC_FIXED });
combineVoxelStates(w, a, b);
console.log(getCollider(w, getVoxelColliders(w, b)[0]).activeCollisionTypes === ActiveCollisionTypes.KINEMATIC_FIXED, getVoxelGrid(w, b).settings.activeCollisionTypes === ActiveCollisionTypes.KINEMATIC_FIXED);
const before = checksum(w);
attempt(() => setVoxelGridSettings(w, b, { activeCollisionTypes: ActiveCollisionTypes.ALL }));
console.log(checksum(w) === before, getVoxelGrid(w, b).settings.activeCollisionTypes === ActiveCollisionTypes.KINEMATIC_FIXED);
```
**Out[6]=**
```text
RangeError: neighboring voxels require matching interaction settings
true true
RangeError: neighboring voxels require matching interaction settings
true true
```

Density is exempt from the neighbor-agreement rule: two joined grids keep independent densities, so one density patch rescales only its own body.

**In[7]:=**
```ts
const w = createWorld({ dims: 3 });
const left = addBody(w, { type: 'dynamic', position: [0, 0, 0] });
const right = addBody(w, { type: 'dynamic', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1], { origin: [-0.5, -0.5, -0.5], density: 2 });
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1], { origin: [-0.5, -0.5, -0.5], density: 3 });
combineVoxelStates(w, a, b);
console.log(getMass(w, left), getMass(w, right));
setVoxelGridSettings(w, b, { density: 4 });
console.log(getMass(w, left), getMass(w, right));
```
**Out[7]=**
```text
2 3
2 4
```

The packed colliders reject the per-collider setters; `getParentVoxelGrid` turns a collider handle into the grid handle to patch.

**In[8]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0]], [1, 1], { friction: 0.7 });
const h = getVoxelColliders(w, id)[0];
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setColliderMaterial(w, h, { friction: 0.5 }));
attempt(() => setActiveEvents(w, h, ActiveEvents.ALL));
setVoxelGridSettings(w, getParentVoxelGrid(w, h), { friction: 0.5 });
console.log(getCollider(w, h).friction, getParentVoxelGrid(w, h) === id);
```
**Out[8]=**
```text
RangeError: edit the parent voxel grid instead of its packed collider
RangeError: edit the parent voxel grid instead of its packed collider
0.5 true
```

### Possible Issues

The merged settings are validated by the catalog rules: an unknown field is a `TypeError` naming the allowed fields in catalog order, and each broken rule names its field.

**In[9]:=**
```ts
const w = createWorld({ dims: 2 });
const id = addVoxelGrid(w, addBody(w, { type: 'static' }), [[0, 0]], [1, 1]);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setVoxelGridSettings(w, id, { grip: 0.4 }));
attempt(() => setVoxelGridSettings(w, id, { friction: -1 }));
attempt(() => setVoxelGridSettings(w, id, { restitution: 2 }));
attempt(() => setVoxelGridSettings(w, id, { density: 0 }));
```
**Out[9]=**
```text
TypeError: voxel settings has no field "grip"; known fields: friction, rollingResistance, rollingFriction, spinningFriction, restitution, density, contributesMass, contactSkin, combine, surfaceVelocity, enabled, sensor, activeCollisionTypes, activeEvents, activeHooks, collisionGroups, solverGroups, hitSpeedThreshold, contactForceThreshold
RangeError: friction must be a finite number >= 0; got -1
RangeError: restitution must be a number from 0 to 1; got 2
RangeError: density must be a finite number > 0; got 0
```

A non-object patch is a `TypeError`, and a handle from a removed grid is dead: `removeVoxelGrid` retires it and every later call on it throws.

**In[10]:=**
```ts
const w = createWorld({ dims: 2 });
const id = addVoxelGrid(w, addBody(w, { type: 'static' }), [[0, 0]], [1, 1]);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setVoxelGridSettings(w, id, null));
removeVoxelGrid(w, id);
attempt(() => setVoxelGridSettings(w, id, { density: 2 }));
```
**Out[10]=**
```text
TypeError: voxel settings must be an object; got null
RangeError: voxel grid handle is not live in this world
```

## See Also

The grid settings pair with [`addVoxelGrid`](addVoxelGrid.md), which sets the initial profile, and [`combineVoxelStates`](combineVoxelStates.md), which enforces matching interaction settings across a joined pair; [`setVoxel`](setVoxel.md) edits occupancy, and [`getParentVoxelGrid`](getParentVoxelGrid.md) routes a packed-collider edit back to the grid.

[`addVoxelGrid`](addVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`removeVoxelGrid`](removeVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L540`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L540)

<!-- END GENERATED -->
