[PhysJS Reference](../../index.md) / [World](index.md) / setRotation

# setRotation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:301`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L301)

**Usage**

```ts
setRotation(world, handle, value)
```

`setRotation(world, handle, value)` sets the orientation of the body `handle` names: a unit quaternion `[w, x, y, z]` in a 3-D world or an angle in radians about +z in a 2-D world, normalized on write and in force from the next `step`.

## Import

```ts
import { setRotation } from '@danielsimonjr/physjs';
```

## Details

- The orientation is the attitude of the body frame relative to the world frame; a body-frame vector rotates into the world frame by the quaternion. The unit is the radian in 2-D, and the convention is the right-hand rule: a positive 2-D angle turns counter-clockwise about +z.
- In a 3-D world `value` is `[w, x, y, z]`; in a 2-D world it is `[angle]`, lifted to the stored quaternion `quaternionFromAxisAngle([0, 0, 1], angle)`. A quaternion entered in a 2-D world throws `TypeError: rotation must be an array of 1 numbers; got [1,0,0,0]`.
- `value` is any array-like of numbers (a plain array or a typed view such as `Float64Array`), checked against the `rotation` `BODY_FIELDS` row: role `pose`, rule `finite`. After the check, `quaternionNormalize` stores a unit quaternion, so any input of non-zero length is accepted and rescaled - `getRotation` always reads a unit quaternion.
- Any body type may be posed: the `rotation` field has role `pose`, so unlike the velocity setters there is no per-type gate, and a `static`, `kinematic-position`, `kinematic-velocity` or `dynamic` body all accept the set. The principal inertia stays in the body frame; the world inertia tensor is derived per query, so the set touches only the rotation column.
- The write takes effect at once: `getRotation` reads it back before any `step`, the value persists until another setter or `step` changes it, and colliders and joint frames attached to the body resolve against the new pose at the next `step`.
- Axis locks constrain velocity, not pose: `constrainVelocity` zeroes the angular velocity on the locked rotation axes after every field write, but a pose set through `setRotation` stands even under `setAxisLocks(..., { rotation: true })`.
- The call wakes the body: `wakeSlot` resets the sleep timer, clears the `asleep` flag on a sleeping body and emits a `wake` event, so the pose set on a sleeper takes effect at the next `step`.
- Validation order: the handle first (`requireSlot` throws `RangeError: body handle N is stale or not from this world` for a removed or foreign handle), then the value (`TypeError` for a wrong length or a non-number, `RangeError` for `NaN` or `Infinity`: `rotation[k] must be a finite number; got NaN`), then the zero-quaternion check (`RangeError: rotation must be a non-zero quaternion [w, x, y, z]`). The whole value is checked before anything is stored, so a rejected write leaves the world unchanged.
- Related: `getRotation` reads the field. `setPosition` sets the other pose column, the `addBody` descriptor takes the same `rotation` value, and `setKinematicTarget` prescribes the pose over time instead of teleporting it; use this setter to pose a body directly.

### TypeScript signatures

```ts
function setRotation(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getAngularVelocity, getBodyType, getRotation, isSleeping, removeBody, setAxisLocks, setRotation, sleepBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Set the orientation of a 3-D body; a non-unit quaternion is normalized on write.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setRotation(world, body, [0, 0, 0, 5]);
console.log(JSON.stringify(getRotation(world, body)));
```
**Out[1]=**
```text
[0,0,0,1]
```

In a 2-D world the call takes an angle about +z and reads it back with `getRotation`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setRotation(world, body, [0.5]);
const round = (x) => +x.toFixed(6);
console.log(JSON.stringify(getRotation(world, body).map(round)));
```
**Out[2]=**
```text
[0.5]
```

### Scope

The `pose` role has no body-type gate: a static body takes the set and keeps it.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
setRotation(world, body, [0, 0, Math.SQRT1_2, Math.SQRT1_2]);
const round = (x) => +x.toFixed(6);
console.log(getBodyType(world, body), JSON.stringify(Array.from(getRotation(world, body)).map(round)));
```
**Out[3]=**
```text
static [0,0,0.707107,0.707107]
```

The read-back angle of a 2-D set wraps to the interval (-pi, pi].

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setRotation(world, body, [Math.PI + 0.1]);
const round = (x) => +x.toFixed(6);
console.log(JSON.stringify(getRotation(world, body).map(round)));
```
**Out[4]=**
```text
[-3.041593]
```

### Properties and Relations

The stored quaternion is rescaled to unit length on every write.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setRotation(world, body, [3, 0, 0, 4]);
const round = (x) => +x.toFixed(6);
console.log(JSON.stringify(Array.from(getRotation(world, body)).map(round)));
```
**Out[5]=**
```text
[0.6,0,0,0.8]
```

Axis locks bound velocity, not pose: a rotation lock keeps the pose set but holds the spin at zero.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: true });
setRotation(world, body, [0, 0, Math.SQRT1_2, Math.SQRT1_2]);
const round = (x) => +x.toFixed(6);
console.log(JSON.stringify([Array.from(getRotation(world, body)).map(round), getAngularVelocity(world, body)]));
```
**Out[6]=**
```text
[[0,0,0.707107,0.707107],[0,0,0]]
```

The set wakes a sleeping body, so the pose is live at the next step.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const before = isSleeping(world, body);
setRotation(world, body, [2]);
const round = (x) => +x.toFixed(6);
console.log(JSON.stringify([before, isSleeping(world, body), getRotation(world, body).map(round)]));
```
**Out[7]=**
```text
[true,false,[2]]
```

### Possible Issues

A wrong length, a non-finite component and the zero quaternion throw before anything is written.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (value) => {
  try {
    setRotation(world, body, value);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2]);
attempt([NaN, 0, 0, 0]);
attempt([0, 0, 0, 0]);
```
**Out[8]=**
```text
TypeError: rotation must be an array of 4 numbers; got [1,2]
RangeError: rotation[0] must be a finite number; got NaN
RangeError: rotation must be a non-zero quaternion [w, x, y, z]
```

The handle of a removed body is stale and the call throws without acting.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  setRotation(world, body, [1]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`getRotation`](getRotation.md) for the read side, [`setPosition`](setPosition.md) for the other pose column, [`setAngularVelocity`](setAngularVelocity.md) for spin instead of attitude, [`setAxisLocks`](setAxisLocks.md) to pin rotation axes, and [`setKinematicTarget`](setKinematicTarget.md) to prescribe the pose over time.

[`getRotation`](getRotation.md) · [`setPosition`](setPosition.md) · [`setAngularVelocity`](setAngularVelocity.md) · [`setAxisLocks`](setAxisLocks.md) · [`setKinematicTarget`](setKinematicTarget.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L301`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L301)

<!-- END GENERATED -->
