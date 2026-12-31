[PhysJS Reference](../../index.md) / [World](index.md) / setColliderEnabled

# setColliderEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:860`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L860)

**Usage**

```ts
setColliderEnabled(world, handle, enabled)
```

`setColliderEnabled(world, handle, enabled)` shows or hides one collider from contacts, sensors, wake lists and queries while keeping its stored geometry, pose and mass; live queries exclude it immediately and event transitions emit at the next step.

## Import

```ts
import { setColliderEnabled } from '@danielsimonjr/physjs';
```

## Details

- The change is a single atomic record patch on the stored collider, so the handle, shape, pose, material and mass are untouched: `getCollider(world, handle)` still returns the record and its mass still contributes to the body's mass picture.
- `enabled` is validated by `setColliderEnabled` through the shared `flag` rule: a non-boolean argument throws `TypeError: enabled must be boolean`. Re-enabling writes a literal `true` into the record rather than deleting the field, and both states read back through `getCollider(world, handle)?.enabled` (absent means true for a collider created without `enabled: false`).
- A disabled collider (`enabled === false`) is skipped by contact discovery, sensor scans, live box queries (`raycast`, `pointQuery`, `overlap`), wind sweeps, sleep-motion sampling, box-body queries and CCD. Because the broad-phase proxies for this handle are dropped on the change, live queries reflect the disable at once with no `step` in between.
- Setting the value that is already stored rewrites the record but clears no caches: the contact-impulse clear and the proxy drop only fire when `enabled` actually changes.
- Disabling a physical (enabled, non-sensor) collider first wakes its own body and every non-sensor body joined by a current touching pair, then retires this collider's stored contact impulses and broad-phase proxies. The touching-pair records are kept, so begin/end transitions still emit at the next step instead of being lost.
- Re-enabling wakes bodies that the restored collider could support, plus the collider's own body. A pair that was disabled and restored between solves starts cold: no stale impulses are reused.
- Existing touching pairs are retained for transition emission, so a sensor sharing the disabled collider emits `sensorEnd` at the next step and `sensorBegin` again after a later re-enable; a plain re-set of a single collider between those two steps is not needed for this.
- Validation order: the record must be live (`RangeError: collider handle N is not live in this world` for a removed, stale or unknown handle), the boolean is checked, and a packed voxel-grid collider is rejected with `RangeError: edit the parent voxel grid instead of its packed collider` because the grid's own controls own those colliders.
- The call works on every collider kind, including individual compound parts and chain segments, so one part of a body can be hidden while the rest stays active; the body's own enablement is never changed here - use `setBodyEnabled` to pause the whole body, which leaves every collider record untouched.
- Captured query trees from `createQueryIndex` keep their snapshot for disabled colliders until `refresh()` is called; live scans see the change at once, the captured index does not.

### TypeScript signatures

```ts
function setColliderEnabled(world: World, handle: ColliderHandle, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addVoxelGrid, createQueryIndex, createWorld, drainEvents, getCollider, getVoxelColliders, isBodyEnabled, pointQuery, raycast, removeCollider, setColliderEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Disable a floor collider: live queries exclude it at once, then re-enable and confirm the record reads back `enabled: true`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hit = () => raycast(world, [-2, 0], [1, 0]);
console.log([pointQuery(world, [0, 0]).join(','), +hit().distance.toFixed(9)].join(' '));
setColliderEnabled(world, handle, false);
console.log([pointQuery(world, [0, 0]).length, hit() === undefined].join(' '));
setColliderEnabled(world, handle, true);
step(world, 0.01);
console.log([pointQuery(world, [0, 0]).join(','), getCollider(world, handle).enabled].join(' '));
```
**Out[1]=**
```text
1 1.5
0 true
1 true
```

The disabled record is untouched: the stored density-derived mass and shape type read back unchanged while no query reaches the collider.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 500, offset: [3, 0, 0] });
const before = [getCollider(world, handle).mass.toPrecision(6), getCollider(world, handle).shape.type].join(' ');
setColliderEnabled(world, handle, false);
const record = getCollider(world, handle);
console.log([before, pointQuery(world, [3, 0, 0]).length, record.mass.toPrecision(6), record.enabled].join(' '));
```
**Out[2]=**
```text
2094.40 sphere 0 2094.40 false
```

### Scope

Hide one part of a two-part compound: the other part stays live and the body itself is never paused.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const left = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [-2, 0, 0] });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [2, 0, 0] });
setColliderEnabled(world, left, false);
console.log([pointQuery(world, [-2, 0, 0]).length, pointQuery(world, [2, 0, 0]).length, isBodyEnabled(world, body)].join(' '));
```
**Out[3]=**
```text
0 1 true
```

The record survives a disable with its shape and mass objects identical; only the boolean flips.

**In[4]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const handle = addCollider(w, body, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 500 });
const record = getCollider(w, handle);
setColliderEnabled(w, handle, false);
const disabled = getCollider(w, handle);
console.log([record.mass === disabled.mass, disabled.shape === record.shape, disabled.enabled].join(' '));
```
**Out[4]=**
```text
true true false
```

### Properties and Relations

A captured `createQueryIndex` tree keeps a disabled collider until `refresh()`; live scans drop it at once.

**In[5]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'dynamic' });
const handle = addCollider(w, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const index = createQueryIndex(w);
console.log(index.pointQuery([0, 0, 0]).join(','));
setColliderEnabled(w, handle, false);
console.log(index.pointQuery([0, 0, 0]).join(','));
index.refresh();
console.log([index.pointQuery([0, 0, 0]).length, index.size].join(' '));
```
**Out[5]=**
```text
1
1
0 0
```

Transitions are preserved across a disable/enable cycle: the touching sensor pair ends at the next step and begins again after restore.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(w, { type: 'static' });
const wallCollider = addCollider(w, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const probe = addBody(w, { type: 'dynamic', position: [0, 0.95] });
addCollider(w, probe, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
step(w, 0.01);
drainEvents(w);
setColliderEnabled(w, wallCollider, false);
step(w, 0.01);
console.log(drainEvents(w).map((e) => e.type).join(','));
setColliderEnabled(w, wallCollider, true);
step(w, 0.01);
console.log(drainEvents(w).map((e) => e.type).join(','));
```
**Out[6]=**
```text
sensorEnd
sensorBegin
```

### Possible Issues

The boolean is validated and the handle must be live: non-boolean throws `TypeError`, and a removed handle throws `RangeError`.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const handle = addCollider(w, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
try {
  setColliderEnabled(w, handle, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
removeCollider(w, handle);
try {
  setColliderEnabled(w, handle, false);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
TypeError: enabled must be boolean
RangeError: collider handle 1 is not live in this world
```

A packed collider owned by a voxel grid cannot be toggled directly; the grid's own API owns it.

**In[8]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const grid = addVoxelGrid(w, body, [[0, 0], [1, 0]], [1, 1]);
const packed = getVoxelColliders(w, grid)[0];
try {
  setColliderEnabled(w, packed, false);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: edit the parent voxel grid instead of its packed collider
```

## See Also

Toggle the event-only mode with [`setSensor`](setSensor.md), pause a whole body with [`setBodyEnabled`](setBodyEnabled.md), create the collider with `enabled: false` through [`addCollider`](addCollider.md), and read the stored state back with [`getCollider`](getCollider.md).

[`setSensor`](setSensor.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`addCollider`](addCollider.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L860`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L860)

<!-- END GENERATED -->
