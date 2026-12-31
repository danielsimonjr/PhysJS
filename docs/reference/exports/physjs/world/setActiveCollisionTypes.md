[PhysJS Reference](../../index.md) / [World](index.md) / setActiveCollisionTypes

# setActiveCollisionTypes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:871`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L871)

**Usage**

```ts
setActiveCollisionTypes(world, handle, mask)
```

`setActiveCollisionTypes(world, handle, mask)` replaces the body-type pairs a collider accepts with an explicit mask from `ActiveCollisionTypes`, and `mask: undefined` deletes the explicit mask again so the default admission rule applies.

## Import

```ts
import { setActiveCollisionTypes } from '@danielsimonjr/physjs';
```

## Details

- Masks use the Rapier body encoding, not the order of the PhysJS body catalog. Each body type holds a row index (`dynamic` 0, `static` 1, `kinematic-position` 2, `kinematic-velocity` 3) and the bit for an unordered pair `{i, j}` is `2 ** (4 * i + j) | 2 ** (4 * j + i)`. The named constants are: `NONE` 0, `DYNAMIC_DYNAMIC` 0x0001, `DYNAMIC_FIXED` 0x0002, `DYNAMIC_KINEMATIC` 0x000c (both kinematic kinds against dynamic bodies), `FIXED_FIXED` 0x0020, `KINEMATIC_FIXED` 0x2200 (both kinematic kinds against static bodies), `KINEMATIC_KINEMATIC` 0xcc00, `DEFAULT` 0x000f, `ALL` 0xee0f, `EVERY_PAIR` 0xee2f. As in Rapier 0.21, `ALL` excludes the `FIXED_FIXED` pair and `EVERY_PAIR` includes it.
- Admission is per candidate pair, not per collider. If either collider carries an explicit mask, the pair is admitted only when the bitwise OR of the two masks contains the bit for that pair of body types; an endpoint without a stored mask contributes `ActiveCollisionTypes.DEFAULT` (0x000f) to the OR. If neither collider carries an explicit mask, the default rule applies instead: the pair qualifies when at least one side initiates it, which is any body whose type is dynamic plus every sensor.
- The OR makes the gate one-sided in both directions. A single collider can restrict only pairs whose bit is absent from the partner's contributed `DEFAULT` and extend pairs its partner did not request (a static or kinematic collider may request a pair with another prescribed body; the partner need not request the same pair). A single collider can never veto a pair the partner's mask contributes: blocking a dynamic-dynamic pair therefore needs explicit masks on both endpoints so no `DEFAULT` bit leaks back in. A mask stored as `0` (`NONE`) still counts as explicit; only `undefined` reverts to the default rule.
- Because `DEFAULT` is 0x000f, every dynamic pair stays eligible against an unrestricted partner even when that partner's own mask drops a dynamic bit; conversely, an explicit `DEFAULT` (0x000f) on a static sensor blocks the `FIXED_FIXED` overlap with an unrestricted static body that the default rule previously admitted.
- `mask` is validated before any state changes: it must be an integer, at least 0, at most 60975 (`EVERY_PAIR`), with no bit set outside `EVERY_PAIR`. Rejected values raise `RangeError: activeCollisionTypes contains an invalid mask`; verified rejections include -1, 0.1, 0.5, NaN, Infinity, 16 (an unused pair bit in the encoding), 65535 and 4294967297. The stored mask is unchanged after a rejected call.
- `mask: undefined` deletes the stored field. A call whose value equals the stored mask returns without touching state. The handle is checked first: a handle that is not live raises `RangeError: collider handle <h> is not live in this world`, and the packed child collider inside a voxel grid raises `RangeError: edit the parent voxel grid instead of its packed collider`; route voxel edits through `setVoxelGridSettings`.
- The edit takes effect on the next detection: the collider's contact geometry is invalidated, and bodies this collider supports are woken, so a sleeping partner reports `isSleeping` false right after the call. Existing touching pairs keep their witnesses so the pair transitions report `contactBegin`/`contactEnd` on the next step instead of restarting.
- Read the stored mask back with `getCollider`; it is `undefined` when no explicit mask is stored. The field survives `snapshot`/`restore` and JSON or YAML scenario round trips, and it is independent of the two-way group filters `setCollisionGroups`/`setSolverGroups` and of the `setSensor` and `setActiveEvents` subscriptions.

### TypeScript signatures

```ts
function setActiveCollisionTypes(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## Examples

Additional imports for these examples

```ts
import { createWorld, addBody, addCollider, step, findContacts, drainEvents, getCollider, querySensorOverlaps, sleepBody, isSleeping, snapshot, restore, removeCollider, setActiveCollisionTypes, ActiveCollisionTypes } from '@danielsimonjr/physjs';
```

### Basic Examples

Two overlapping dynamic circles whose colliders both carry `DYNAMIC_FIXED` are not paired; changing one collider's mask to `DYNAMIC_DYNAMIC` admits the pair at once and the next step reports the transition.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ballA = addBody(w, { type: 'dynamic' });
const ca = addCollider(w, ballA, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  activeCollisionTypes: ActiveCollisionTypes.DYNAMIC_FIXED,
});
const ballB = addBody(w, { type: 'dynamic', position: [0.8, 0] });
addCollider(w, ballB, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  activeCollisionTypes: ActiveCollisionTypes.DYNAMIC_FIXED,
});
console.log(findContacts(w).length);
setActiveCollisionTypes(w, ca, ActiveCollisionTypes.DYNAMIC_DYNAMIC);
console.log(findContacts(w).length);
step(w, 0.01);
console.log(drainEvents(w).map((e) => e.type).join(','));
console.log(getCollider(w, ca).activeCollisionTypes === ActiveCollisionTypes.DYNAMIC_DYNAMIC);
```
**Out[1]=**
```text
0
1
contactBegin
true
```

An explicit `DEFAULT` on a static sensor blocks the fixed-fixed overlap; `EVERY_PAIR` restores it, and clearing the mask with `undefined` returns to the default rule under which a sensor initiates the pair again.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const probe = addBody(w, { type: 'static' });
const cp = addCollider(w, probe, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  sensor: true,
  activeCollisionTypes: ActiveCollisionTypes.DEFAULT,
});
const wall = addBody(w, { type: 'static', position: [0.9, 0] });
addCollider(w, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(querySensorOverlaps(w, cp).length);
setActiveCollisionTypes(w, cp, ActiveCollisionTypes.EVERY_PAIR);
console.log(querySensorOverlaps(w, cp).length);
setActiveCollisionTypes(w, cp, undefined);
console.log(querySensorOverlaps(w, cp).length, getCollider(w, cp).activeCollisionTypes);
```
**Out[2]=**
```text
0
1
1 undefined
```

### Scope

Two prescribed static solids are not paired by default; their pair exists only while a mask admits it.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(w, { type: 'static' });
const ca = addCollider(w, a, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const b = addBody(w, { type: 'static', position: [0.9, 0] });
addCollider(w, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(findContacts(w).length);
setActiveCollisionTypes(w, ca, ActiveCollisionTypes.FIXED_FIXED);
console.log(findContacts(w).length);
setActiveCollisionTypes(w, ca, undefined);
console.log(findContacts(w).length);
```
**Out[3]=**
```text
0
1
0
```

The gate is the OR of the two masks: `ALL` lacks the fixed-fixed bit, yet a partner whose mask supplies `FIXED_FIXED` pulls the pair through.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const probe = addBody(w, { type: 'static' });
const cp = addCollider(w, probe, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  sensor: true,
  activeCollisionTypes: ActiveCollisionTypes.ALL,
});
const wall = addBody(w, { type: 'static', position: [0.9, 0] });
const cw = addCollider(w, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(querySensorOverlaps(w, cp).length);
setActiveCollisionTypes(w, cw, ActiveCollisionTypes.FIXED_FIXED);
console.log(querySensorOverlaps(w, cp).length);
```
**Out[4]=**
```text
0
1
```

### Properties and Relations

Blocking a live pair needs both endpoints to hold explicit masks without the pair bit: clearing both to `NONE` leaves no bit in the OR, wakes the sleeping body and retires the recycled contact state.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0], solver: { recycleContacts: true } });
const a = addBody(w, { type: 'dynamic' });
const ca = addCollider(w, a, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  activeCollisionTypes: ActiveCollisionTypes.DYNAMIC_DYNAMIC,
});
const wall = addBody(w, { type: 'static', position: [0.9, 0] });
const cw = addCollider(w, wall, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  activeCollisionTypes: ActiveCollisionTypes.DYNAMIC_FIXED,
});
step(w, 0.01);
sleepBody(w, a);
console.log(isSleeping(w, a), w.solver.cache.size, w.solver.manifolds.size);
setActiveCollisionTypes(w, ca, ActiveCollisionTypes.NONE);
console.log(isSleeping(w, a), w.solver.cache.size, w.solver.manifolds.size);
setActiveCollisionTypes(w, cw, ActiveCollisionTypes.NONE);
console.log(findContacts(w).length);
```
**Out[5]=**
```text
true 1 1
false 0 0
0
```

The mask is part of the state that `snapshot` captures, so `restore` puts the earlier mask back.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const ca = addCollider(w, ball, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  activeCollisionTypes: ActiveCollisionTypes.DYNAMIC_FIXED,
});
const saved = snapshot(w);
setActiveCollisionTypes(w, ca, ActiveCollisionTypes.EVERY_PAIR);
console.log(getCollider(w, ca).activeCollisionTypes === ActiveCollisionTypes.EVERY_PAIR);
restore(w, saved);
console.log(getCollider(w, ca).activeCollisionTypes === ActiveCollisionTypes.DYNAMIC_FIXED);
```
**Out[6]=**
```text
true
true
```

### Possible Issues

Every non-negative integer except a subset of `EVERY_PAIR` is rejected; values outside the pair encoding, fractional and non-finite arguments all raise the same `RangeError` and leave the stored mask unchanged.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const ca = addCollider(w, ball, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  activeCollisionTypes: ActiveCollisionTypes.DYNAMIC_FIXED,
});
for (const mask of [-1, 0.5, Infinity, 16, 65535, 4294967297]) {
  try {
    setActiveCollisionTypes(w, ca, mask);
    console.log('accepted ' + mask);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
console.log(getCollider(w, ca).activeCollisionTypes);
```
**Out[7]=**
```text
RangeError: activeCollisionTypes contains an invalid mask
RangeError: activeCollisionTypes contains an invalid mask
RangeError: activeCollisionTypes contains an invalid mask
RangeError: activeCollisionTypes contains an invalid mask
RangeError: activeCollisionTypes contains an invalid mask
RangeError: activeCollisionTypes contains an invalid mask
2
```

The handle is checked before anything else, so a detached handle is a `RangeError` even though the mask itself is valid.

**In[8]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(w, { type: 'dynamic' });
const ca = addCollider(w, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
removeCollider(w, ca);
try {
  setActiveCollisionTypes(w, ca, ActiveCollisionTypes.EVERY_PAIR);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: collider handle 1 is not live in this world
```

## See Also

Companions: [`getCollider`](getCollider.md) reads the stored mask, [`setVoxelGridSettings`](setVoxelGridSettings.md) routes voxel-grid edits, and [`setCollisionGroups`](setCollisionGroups.md)/[`setActiveEvents`](setActiveEvents.md) filter pairs independently.

[`getCollider`](getCollider.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`setCollisionGroups`](setCollisionGroups.md) · [`setSolverGroups`](setSolverGroups.md) · [`setActiveEvents`](setActiveEvents.md) · [`setSensor`](setSensor.md) · [`snapshot`](snapshot.md) · [`restore`](restore.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L871`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L871)

<!-- END GENERATED -->
