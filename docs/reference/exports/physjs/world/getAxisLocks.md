[PhysJS Reference](../../index.md) / [World](index.md) / getAxisLocks

# getAxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:70`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L70)

**Usage**

```ts
getAxisLocks(world, body)
```

`getAxisLocks(world, body)` reads a copy of the body's world-axis motion locks as `Required<AxisLocks>`; a body with no stored lock record reads as fully free: `translation` all `false` and `rotation` `false`.

## Import

```ts
import { getAxisLocks } from '@danielsimonjr/physjs';
```

## Details

- `translation` holds one boolean per world axis: length 2 in a 2-D world, length 3 in a 3-D world. Each locked axis has its linear velocity component force-zeroed at every velocity write and step.
- `rotation` reads as a boolean when every world rotation axis shares one state — `true` fully locked, `false` fully free — and as a per-axis array `[x, y, z]` otherwise. In a 2-D world the single axis is the planar Z flag, so the rotation read is always `true` or `false`.
- The result is a copy. Editing the returned arrays leaves the stored locks unchanged; replace the stored locks with `setAxisLocks`.
- Clearing every flag with `setAxisLocks` removes the stored record, and `setBodyType` deletes the record on a type change from `dynamic`; both leave the read at the all-free defaults.
- The read accepts static and kinematic bodies: imported Box2D/Box3D snapshots may carry passive lock records on non-dynamic bodies, while `setAxisLocks` installs locks on dynamic bodies only.
- Only the handle is validated. `requireSlot` throws `RangeError: body handle <n> is stale or not from this world` for a removed or foreign handle. The call throws nothing else.
- Related: `setAxisLocks` (the writer that replaces the locks), `installAxisLocks` (prescribed-body form used by Box recordings), `projectLockedVelocity` (the projection the locks drive), `setBodyType` (drops the record on a type change), and the `AxisLocks` argument type.

### TypeScript signatures

```ts
function getAxisLocks(world: World, body: BodyHandle): Required<AxisLocks>
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getAxisLocks, setAxisLocks, setBodyType } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the locks installed by setAxisLocks: one flag per translation axis and the partial rotation mask kept as an array.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 4] });
setAxisLocks(world, body, { translation: [true, false, true], rotation: [true, true, false] });
console.log(JSON.stringify(getAxisLocks(world, body)));
```
**Out[1]=**
```text
{"translation":[true,false,true],"rotation":[true,true,false]}
```

A body with no locks reads as fully free.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify(getAxisLocks(world, body)));
```
**Out[2]=**
```text
{"translation":[false,false,false],"rotation":false}
```

### Scope

In a 2-D world translation has two flags and the single Z lock [true] reads collapsed as `true`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const disk = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
setAxisLocks(world, disk, { rotation: [true] });
console.log(JSON.stringify(getAxisLocks(world, disk)));
```
**Out[3]=**
```text
{"translation":[false,false],"rotation":true}
```

The result is a copy: filling the returned arrays does not change the stored locks.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 4] });
setAxisLocks(world, body, { translation: [true, false, false], rotation: [true, false, false] });
const copy = getAxisLocks(world, body);
copy.translation.fill(false);
copy.rotation.fill(false);
console.log(JSON.stringify(getAxisLocks(world, body)));
```
**Out[4]=**
```text
{"translation":[true,false,false],"rotation":[true,false,false]}
```

### Properties and Relations

A rotation mask with every axis set collapses to the boolean `true`, and clearing every axis removes the record so the read returns `false`.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: [true, true, true] });
const fullyLocked = getAxisLocks(world, body).rotation;
setAxisLocks(world, body, { rotation: [false, false, false] });
const cleared = getAxisLocks(world, body).rotation;
console.log(JSON.stringify([fullyLocked, cleared]));
```
**Out[5]=**
```text
[true,false]
```

setBodyType deletes the lock record, so a type change away from dynamic resets the read.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: [false, true, false] });
setBodyType(world, body, 'static');
console.log(JSON.stringify(getAxisLocks(world, body)));
```
**Out[6]=**
```text
{"translation":[false,false,false],"rotation":false}
```

### Possible Issues

The rotation read has two shapes: a partial mask is an array, but the all-locked body reads as the boolean `true`.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: [true, false, true] });
const partial = getAxisLocks(world, body).rotation;
setAxisLocks(world, body, { rotation: [true, true, true] });
const full = getAxisLocks(world, body).rotation;
console.log(JSON.stringify([partial, typeof partial, full, typeof full]));
```
**Out[7]=**
```text
[[true,false,true],"object",true,"boolean"]
```

A handle from another world is stale in this one and the call throws.

**In[8]:=**
```ts
const from = createWorld({ dims: 3, gravity: [0, 0, 0] });
const to = createWorld({ dims: 3, gravity: [0, 0, 0] });
const handle = addBody(to, { type: 'dynamic', mass: 1 });
try {
  getAxisLocks(from, handle);
} catch (e) {
  console.log(e.name);
}
```
**Out[8]=**
```text
RangeError
```

## See Also

See [`setAxisLocks`](setAxisLocks.md) for the writer that replaces the locks, [`getAngularVelocity`](getAngularVelocity.md) to observe the projected spin, [`getLinearVelocity`](getLinearVelocity.md) to observe the projected translation, and [`setBodyType`](setBodyType.md) for the change that clears the record.

[`setAxisLocks`](setAxisLocks.md) · [`setBodyType`](setBodyType.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getLinearVelocity`](getLinearVelocity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L70`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L70)

<!-- END GENERATED -->
