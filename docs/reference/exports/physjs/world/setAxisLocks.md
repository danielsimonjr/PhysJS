[PhysJS Reference](../../index.md) / [World](index.md) / setAxisLocks

# setAxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L36)

**Usage**

```ts
setAxisLocks(world, body, locks)
```

`setAxisLocks(world, body, locks)` replaces every world-axis motion lock of a dynamic body with `locks`, clearing any omitted axes, and immediately zeroes the locked linear and angular velocity components while the free components keep their values.

## Import

```ts
import { setAxisLocks } from '@danielsimonjr/physjs';
```

## Details

- `locks` is an `AxisLocks` record with at most two keys, `translation` and `rotation`; an unknown key throws `TypeError: motion locks has no field "<key>"; known fields: translation, rotation`, and a non-record throws `TypeError: motion locks must be an object`.
- `translation` holds one boolean per world axis — length 2 in a 2-D world, length 3 in a 3-D world. A locked axis has its linear velocity component force-zeroed at every velocity write, impulse, gravity step and contact solve.
- `translation: undefined` is equivalent to all axes free. A non-array, a wrong length, a hole, or a non-boolean entry throws `RangeError: invalid motion locks`; the call is atomic and leaves the previous locks and body state untouched.
- `rotation` accepts `true` (lock every rotation), `false` (free), or a per-axis mask of `world.dims === 3 ? 3 : 1` booleans: `[x, y, z]` in 3-D and `[z]` in 2-D, where z is the single planar rotation. A mask with every axis set is stored collapsed as `true`; a partially set mask is stored as the array; `false` entries in any form clear the axis.
- Installing locks performs three immediate actions even when the record does not change: `constrainVelocity` zeroes the locked components of the body's current linear and angular velocity (free components keep their values), `clearBodyImpulses` drops the warm-start contact impulses (locking a previously responsive axis yields zero contact response on the next step), and `wakeSlot` wakes a sleeping body.
- Locks are world-axis based: unlike a body-frame lock, a rotation mask `[true, false, true]` blocks spin about the world X and Z axes regardless of the body's orientation, and constraint effective masses use the free directions only (for example, the inverse point mass along a free axis drops locked-axis terms).
- Semantics are replacement, not merge: `setAxisLocks(world, body, {})` clears every lock, and when no flag remains the stored record is deleted so `getAxisLocks` reads the all-free defaults. A change of body type through `setBodyType` deletes the record too.
- The call works on dynamic bodies only and throws `RangeError: expected dynamic body` otherwise; the exported `installAxisLocks` variant is the Box-recording form that also accepts prescribed (non-dynamic) bodies.
- Related: `getAxisLocks` reads a copy of the stored locks, `projectLockedVelocity` is the projection the locks drive, `installAxisLocks` installs locks on prescribed bodies, the `AxisLocks` type defines the record shape, and scenario `axisLocks` fields on assets and instances feed the same store through loading.

### TypeScript signatures

```ts
function setAxisLocks(world: World, body: BodyHandle, locks: AxisLocks): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyAngularImpulse, createWorld, getAngularVelocity, getAxisLocks, getLinearVelocity, setAxisLocks, setBodyType } from '@danielsimonjr/physjs';
```

### Basic Examples

Install per-axis locks: the locked components of the current velocity are zeroed at once and the free components keep their values.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 4], linearVelocity: [1, 2, 3], angularVelocity: [4, 5, 6] });
setAxisLocks(world, body, { translation: [false, true, false], rotation: [false, true, false] });
console.log(JSON.stringify([getLinearVelocity(world, body), getAngularVelocity(world, body)]));
```
**Out[1]=**
```text
[[1,0,3],[4,0,6]]
```

The boolean form locks every rotation axis in one flag and stores the collapsed record.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [1, 2, 3] });
setAxisLocks(world, body, { rotation: true });
console.log(JSON.stringify([getAngularVelocity(world, body), getAxisLocks(world, body)]));
```
**Out[2]=**
```text
[[0,0,0],{"translation":[false,false,false],"rotation":true}]
```

### Scope

In a 2-D world the rotation mask has the single planar Z entry: [true] stops the spin and a later [false] unlocks it.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const disk = addBody(world, { type: 'dynamic', mass: 1, inertia: [2], angularVelocity: [5] });
setAxisLocks(world, disk, { rotation: [true] });
const stopped = getAngularVelocity(world, disk);
setAxisLocks(world, disk, { rotation: [false] });
applyAngularImpulse(world, disk, [4]);
console.log(JSON.stringify([stopped, getAngularVelocity(world, disk)]));
```
**Out[3]=**
```text
[[0],[2]]
```

Replacement semantics: omitted keys are cleared, so an empty record removes every lock.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
setAxisLocks(world, body, { translation: [true, true, false], rotation: true });
setAxisLocks(world, body, {});
console.log(JSON.stringify(getAxisLocks(world, body)));
```
**Out[4]=**
```text
{"translation":[false,false,false],"rotation":false}
```

### Properties and Relations

A rotation mask with every axis set is stored as the boolean true; clearing every flag deletes the record.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: [true, true, true] });
const full = getAxisLocks(world, body).rotation;
setAxisLocks(world, body, {});
const cleared = getAxisLocks(world, body);
console.log(JSON.stringify([full, cleared]));
```
**Out[5]=**
```text
[true,{"translation":[false,false,false],"rotation":false}]
```

setBodyType removes the stored locks on a type change, after which setAxisLocks refuses the non-dynamic body.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: [false, true, false] });
setBodyType(world, body, 'static');
try {
  setAxisLocks(world, body, { rotation: [false, true, false] });
} catch (e) {
  console.log(JSON.stringify([getAxisLocks(world, body), e.message]));
}
```
**Out[6]=**
```text
[{"translation":[false,false,false],"rotation":false},"expected dynamic body"]
```

### Possible Issues

Translation needs one boolean per world axis; a wrong length throws and the call is atomic.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
setAxisLocks(world, body, { translation: [true, false, true] });
try {
  setAxisLocks(world, body, { translation: [true, false] });
} catch (e) {
  console.log(JSON.stringify([e.name, e.message, getAxisLocks(world, body)]));
}
```
**Out[7]=**
```text
["RangeError","invalid motion locks",{"translation":[true,false,true],"rotation":false}]
```

Unknown keys throw a TypeError naming the first bad field, and flags must be real booleans.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  setAxisLocks(world, body, { rotate: true });
} catch (e) {
  console.log(`${e.name}: ${e.message}`);
}
try {
  setAxisLocks(world, body, { rotation: [true, true, 0] });
} catch (e) {
  console.log(e.message);
}
```
**Out[8]=**
```text
TypeError: motion locks has no field "rotate"; known fields: translation, rotation
invalid motion locks
```

## See Also

See [`getAxisLocks`](getAxisLocks.md) for the reader, [`getAngularVelocity`](getAngularVelocity.md) and [`getLinearVelocity`](getLinearVelocity.md) to observe the projected velocity, [`setBodyType`](setBodyType.md) for the change that removes the locks, and [`AxisLocks`](AxisLocks.md) for the lock record type.

[`getAxisLocks`](getAxisLocks.md) · [`getLinearVelocity`](getLinearVelocity.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`setBodyType`](setBodyType.md) · [`AxisLocks`](AxisLocks.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L36)

<!-- END GENERATED -->
