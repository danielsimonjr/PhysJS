[PhysJS Reference](../../index.md) / [World](index.md) / setLinearVelocity

# setLinearVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:303`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L303)

**Usage**

```ts
setLinearVelocity(world, handle, value)
```

`setLinearVelocity(world, handle, value)` sets the world-frame linear velocity of the body `handle` names in m/s; the write takes effect at once and the value persists until damping, forces, locks or contacts change it.

## Import

```ts
import { setLinearVelocity } from '@danielsimonjr/physjs';
```

## Details

- The unit is metres per second (m/s) and the frame is world. In a 3-D world `value` is `[vx, vy, vz]`; in a 2-D world it is `[vx, vy]`, lifted to the stored 3-vector `[vx, vy, 0]`, and the z component stays 0.
- `value` is any array-like of numbers: a plain array or a typed view such as `Float64Array`. The length must match the world dimension (2 in a 2-D world, 3 in a 3-D world), checked against the `linearVelocity` `BODY_FIELDS` row through `readValue`.
- The body type gates the call: `static` and `kinematic-position` do not integrate velocity, so a nonzero value throws `RangeError: linearVelocity must be zero on a <type> body, which does not integrate velocity`; an all-zero value is accepted. `dynamic` and `kinematic-velocity` accept any finite value.
- The write takes effect immediately. `getLinearVelocity` reads it back before any `step`, and a `dynamic` or `kinematic-velocity` body keeps the value across steps (linear damping 0 by default), moving `v * dt` per step.
- Axis locks apply after the write: `constrainVelocity` forces every component on a locked world axis back to zero, so a set on a locked axis does not stick. Use `setAxisLocks` to change the locks, and clear the lock before setting the velocity.
- The call wakes the body: `wakeSlot` resets the sleep timer, clears the `asleep` flag on a sleeping body and queues a `wake` event, so a velocity set on a sleeper takes effect at the next `step`.
- Validation order: the handle first (`requireSlot` throws `RangeError: body handle N is stale or not from this world` for a removed or foreign handle), then the value (`TypeError` for a wrong length or non-number, `RangeError` for `NaN` or `Infinity`), then the type gate. Nothing is written when a check fails.
- Related: `getLinearVelocity` reads the field. A `setBodyType` change to `static` or `kinematic-position` zeroes the stored velocity. `setKinematicTarget` prescribes motion instead, deriving velocity from a pose target; use this setter only for body types that integrate.

### TypeScript signatures

```ts
function setLinearVelocity(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getBodyType, getLinearVelocity, getPosition, isSleeping, removeBody, setAxisLocks, setLinearVelocity, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set the world velocity of a 3-D body and read it back immediately.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [1.5, 0, -2]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[1.5,0,-2]
```

In a 2-D world the call takes two components, stores the lifted 3-vector and integrates the position.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [2, 0.5]);
const stored = Array.from(world.bodies.fields.linearVelocity.slice(0, 3));
step(world, 0.5);
console.log(JSON.stringify([getLinearVelocity(world, body), stored, getPosition(world, body)]));
```
**Out[2]=**
```text
[[2,0.5],[2,0.5,0],[1,0.25]]
```

### Scope

A static body accepts an all-zero velocity but rejects any nonzero value.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
setLinearVelocity(world, body, [0, 0, 0]);
try {
  setLinearVelocity(world, body, [1, 0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(JSON.stringify([getLinearVelocity(world, body), getBodyType(world, body)]));
```
**Out[3]=**
```text
RangeError: linearVelocity must be zero on a static body, which does not integrate velocity
[[0,0,0],"static"]
```

A kinematic-velocity body integrates the set velocity and keeps it after the step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-velocity' });
setLinearVelocity(world, body, [2, 0.5]);
step(world, 1);
console.log(JSON.stringify([getPosition(world, body), getLinearVelocity(world, body)]));
```
**Out[4]=**
```text
[[2,0.5],[2,0.5]]
```

### Properties and Relations

Axis locks project the write: components on locked world axes are zeroed right after the set.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 4] });
setAxisLocks(world, body, { translation: [true, false, true] });
setLinearVelocity(world, body, [1, 2, 3]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[5]=**
```text
[0,2,0]
```

The set wakes a sleeping body so the velocity acts at the next step.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const before = isSleeping(world, body);
setLinearVelocity(world, body, [0, 1, 0]);
console.log(JSON.stringify([before, isSleeping(world, body), getLinearVelocity(world, body)]));
```
**Out[6]=**
```text
[true,false,[0,1,0]]
```

### Possible Issues

A wrong length or a non-finite component throws before anything is written.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (value) => {
  try {
    setLinearVelocity(world, body, value);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2, 3]);
attempt([3, NaN]);
console.log(String(world.bodies.fields.linearVelocity[0]));
```
**Out[7]=**
```text
TypeError: linearVelocity must be an array of 2 numbers; got [1,2,3]
RangeError: linearVelocity[1] must be a finite number; got NaN
0
```

The handle of a removed body is stale and the call throws without acting.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  setLinearVelocity(world, body, [1, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`getLinearVelocity`](getLinearVelocity.md) for the read side, [`setAngularVelocity`](setAngularVelocity.md) for spin, [`setAxisLocks`](setAxisLocks.md) to pin components at zero, [`setBodyType`](setBodyType.md) for which types integrate, and [`step`](step.md) for when the velocity moves the body.

[`getLinearVelocity`](getLinearVelocity.md) · [`setAngularVelocity`](setAngularVelocity.md) · [`setAxisLocks`](setAxisLocks.md) · [`setBodyType`](setBodyType.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L303`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L303)

<!-- END GENERATED -->
