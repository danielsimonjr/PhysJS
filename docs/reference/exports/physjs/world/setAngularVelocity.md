[PhysJS Reference](../../index.md) / [World](index.md) / setAngularVelocity

# setAngularVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:305`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L305)

**Usage**

```ts
setAngularVelocity(world, handle, value)
```

`setAngularVelocity(world, handle, value)` sets the world-frame angular velocity of the body that `handle` names, in radians per second (rad/s); the write is immediate, and `step` advances the body's orientation from this value.

## Import

```ts
import { setAngularVelocity } from '@danielsimonjr/physjs';
```

## Details

- The unit is rad/s, taken by the right-hand rule about the world axes. In a 3-D world `value` is `[wx, wy, wz]`; in a 2-D world it is the scalar `[wz]` about +z, stored as the lifted 3-vector `[0, 0, wz]`.
- The write is immediate and stays exact: `getAngularVelocity` reads back the same numbers the call stored, independent of the body's orientation, because the field is in world coordinates and receives no normalization or frame transform. `Float64Array` inputs are copied into the store.
- On a dynamic body the value is the initial condition for the next step: `step` then applies implicit angular damping by the factor `1 / (1 + dt * angularDamping)` and contact or joint impulses, so a spin set before a step is what reacts while the solver runs. A kinematic-velocity body gets neither loads nor damping, so its value persists exactly and `step` turns its orientation by `q <- exp(w dt / 2) q`.
- Only integrating body types accept a non-zero value: `dynamic` and `kinematic-velocity`. On a `static` or `kinematic-position` body a value with any non-zero component throws a `RangeError` and nothing is written; the zero vector is always accepted.
- A rotation axis lock applies at the write itself: after storing the value, `constrainVelocity` zeroes every locked component immediately, so `getAngularVelocity` never reports a locked axis as spinning.
- The call wakes a sleeping body and resets its sleep timer to zero, queueing a `wake` event.
- The handle is checked before the value. `RangeError` when the handle is stale or is not from this world, `TypeError` when `value` is not an array of the right length for the world dimension, `RangeError` when a component is not a finite number, and `RangeError` when a non-zero value is given to a body type that does not integrate. Nothing is written when a check fails.
- Related: `getAngularVelocity` (the matching reader), `setLinearVelocity` (the same field-setter pattern for linear velocity, m/s), `applyAngularImpulse` (adds `I^-1 L` to the current spin instead of replacing it), `setBodyType` (which types integrate), `step`.

### TypeScript signatures

```ts
function setAngularVelocity(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getAngularVelocity, getRotation, isSleeping, removeBody, setAngularVelocity, setAxisLocks, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set and read back; the stored numbers are the numbers given.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 3] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 3] });
setAngularVelocity(world, a, [1, 2, 3]);
setAngularVelocity(world, b, new Float64Array([4, 0, 0]));
console.log(JSON.stringify([getAngularVelocity(world, a), getAngularVelocity(world, b)]));
```
**Out[1]=**
```text
[[1,2,3],[4,0,0]]
```

A 2-D call takes the scalar spin about +z; the body keeps the set spin and turns by w * dt over a step.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
setAngularVelocity(world, body, [4]);
step(world, 0.25);
const round = (x) => +x.toFixed(6);
console.log(JSON.stringify({ omega: getAngularVelocity(world, body), angle: getRotation(world, body).map(round) }));
```
**Out[2]=**
```text
{"omega":[4],"angle":[1]}
```

The call wakes a body put to sleep with sleepBody.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
sleepBody(world, body);
setAngularVelocity(world, body, [3]);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), omega: getAngularVelocity(world, body) }));
```
**Out[3]=**
```text
{"sleeping":false,"omega":[3]}
```

### Scope

The velocity is world-frame: a tilted body and an unrotated body store the same components unchanged.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const flat = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const tilted = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], rotation: [Math.cos(Math.PI / 4), 0, 0, Math.sin(Math.PI / 4)] });
setAngularVelocity(world, flat, [0, 1, 0]);
setAngularVelocity(world, tilted, [0, 1, 0]);
console.log(JSON.stringify([getAngularVelocity(world, flat), getAngularVelocity(world, tilted)]));
```
**Out[4]=**
```text
[[0,1,0],[0,1,0]]
```

On a kinematic-velocity body the set spin persists exactly and step turns the body by w * dt.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-velocity' });
setAngularVelocity(world, body, [2]);
step(world, 0.5);
const round = (x) => +x.toFixed(6);
console.log(JSON.stringify({ omega: getAngularVelocity(world, body), angle: getRotation(world, body).map(round) }));
```
**Out[5]=**
```text
{"omega":[2],"angle":[1]}
```

### Properties and Relations

A spin set before a step decays by the implicit damping factor 1 / (1 + dt * angularDamping): 4 * 0.5 = 2.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2], angularDamping: 2 });
setAngularVelocity(world, body, [4]);
step(world, 0.5);
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[6]=**
```text
[2]
```

With rotation locks installed, the write projects onto the free axes at the call and stores [0, 5, 0].

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 4] });
setAxisLocks(world, body, { translation: [false, true, false], rotation: [true, false, true] });
setAngularVelocity(world, body, [4, 5, 6]);
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[7]=**
```text
[0,5,0]
```

### Possible Issues

Static and kinematic-position bodies do not integrate velocity: only the zero vector is accepted there, while kinematic-velocity takes any finite spin.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const s = addBody(world, { type: 'static' });
const k = addBody(world, { type: 'kinematic-position' });
const m = addBody(world, { type: 'kinematic-velocity' });
const attempt = (body, value) => {
  try {
    setAngularVelocity(world, body, value);
    console.log('ok: ' + JSON.stringify(getAngularVelocity(world, body)));
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(s, [1, 0, 0]);
attempt(k, [0, 0, 1]);
attempt(s, [0, 0, 0]);
attempt(m, [0, 2, 0]);
```
**Out[8]=**
```text
RangeError: angularVelocity must be zero on a static body, which does not integrate velocity
RangeError: angularVelocity must be zero on a kinematic-position body, which does not integrate velocity
ok: [0,0,0]
ok: [0,2,0]
```

Wrong length and non-finite components throw before anything is written, and a removed body has a stale handle.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 3] });
const flat = createWorld({ dims: 2, gravity: [0, 0] });
const b = addBody(flat, { type: 'dynamic', mass: 1, inertia: [1] });
const attempt = (w, body, value) => {
  try {
    setAngularVelocity(w, body, value);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(world, a, [1, 0]);
attempt(flat, b, [NaN]);
console.log(JSON.stringify(getAngularVelocity(world, a)));
removeBody(world, a);
try {
  setAngularVelocity(world, a, [1, 0, 0]);
} catch (e) {
  console.log(e.name);
}
```
**Out[9]=**
```text
TypeError: angularVelocity must be an array of 3 numbers; got [1,0]
RangeError: angularVelocity[0] must be a finite number; got NaN
[0,0,0]
RangeError
```

## See Also

See [`getAngularVelocity`](getAngularVelocity.md) for the matching reader, [`applyAngularImpulse`](applyAngularImpulse.md) for an added spin change instead of a replacement, [`setAxisLocks`](setAxisLocks.md) for the locks the write projects onto, [`isSleeping`](isSleeping.md) for the sleep the call clears, and [`addBody`](addBody.md) for setting an initial `angularVelocity` in the descriptor.

[`getAngularVelocity`](getAngularVelocity.md) · [`applyAngularImpulse`](../dynamics/applyAngularImpulse.md) · [`setAxisLocks`](setAxisLocks.md) · [`isSleeping`](../dynamics/isSleeping.md) · [`addBody`](addBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L305`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L305)

<!-- END GENERATED -->
