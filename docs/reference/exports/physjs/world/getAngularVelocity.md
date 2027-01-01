[PhysJS Reference](../../index.md) / [World](index.md) / getAngularVelocity

# getAngularVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:353`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L353)

**Usage**

```ts
getAngularVelocity(world, body, out?)
```

`getAngularVelocity(world, body, out?)` reads a body's world-frame angular velocity in rad/s: a three-component vector `[wx, wy, wz]` in 3-D, or the one-component axial form `[omega]` about +z in a 2-D world.

## Import

```ts
import { getAngularVelocity } from '@danielsimonjr/physjs';
```

## Details

- The result is a 3-vector `[wx, wy, wz]` in rad/s in world axes; positive components follow the right-hand rule about +x, +y and +z. In a `dims: 2` world only the z component exists, so the result is `[omega]`, where `omega` is the right-hand-rule spin rate about +z in rad/s.
- It is a generated `FieldGetter` over the `angularVelocity` column of `BODY_FIELDS`, the same table that backs `setAngularVelocity`, `getLinearVelocity` and `getRotation`. A new body reads `[0, 0, 0]` (3-D) or `[0]` (2-D) unless its descriptor gives `angularVelocity`.
- Without `out` the getter returns a new array each call, so mutating the result never affects the body. With `out` (any `NumericOutput`, such as `Float64Array`), the getter writes the components into `out` and returns it, so a simulation loop can reuse one buffer. An `out` shorter than the component count throws `TypeError: angularVelocity needs an out array of length 3` (length 1 in 2-D).
- Reading works for every body type: static, dynamic, `kinematic-position` and `kinematic-velocity`. Only the matching setter is restricted by type: `setAngularVelocity` accepts only zero on a type that does not integrate velocity (`static` and `kinematic-position`).
- `setAngularVelocity` checks each component against the `finite` rule (rejecting `NaN` and `Infinity` with a `RangeError` named `angularVelocity[k]`), writes the field, then re-applies the axis locks and wakes the body. `getAngularVelocity` checks only the handle and the length of `out`, and it does not wake the body.
- A handle that names no live body in `world`, such as the handle of a removed body, throws `RangeError: body handle N is not a live body in this world`. A body handle carries a slot index and a generation, but no world identity. A handle from another world is not detected when `world` holds a live body with the same number: the getter then returns the angular velocity of that unrelated body.
- Companions: `setAngularVelocity` writes the field, `applyAngularImpulse` changes it immediately at the call, `applyTorque` accumulates a torque that changes it during the next `step`, `getLinearVelocity` reads translational motion, and `getRotation` reads the pose the angular velocity integrates.

### TypeScript signatures

```ts
function getAngularVelocity(world: World, handle: BodyHandle): number[]
function getAngularVelocity<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyAngularImpulse, applyTorque, createWorld, getAngularVelocity, removeBody, setAngularVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the angular velocity of a fresh 3-D body (all zeros), set it, and read it back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const fresh = getAngularVelocity(world, body);
assert.deepEqual(fresh, [0, 0, 0]);
console.log(JSON.stringify(fresh));
setAngularVelocity(world, body, [1, -2, 0.5]);
const spin = getAngularVelocity(world, body);
assert.deepEqual(spin, [1, -2, 0.5]);
console.log(JSON.stringify(spin));
```
**Out[1]=**
```text
[0,0,0]
[1,-2,0.5]
```

In a 2-D world the angular velocity is the one-component axial form about +z.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [4]);
const spin = getAngularVelocity(world, body);
assert.deepEqual(spin, [4]);
console.log(JSON.stringify(spin));
```
**Out[2]=**
```text
[4]
```

### Scope

Reuse an allocation-free `Float64Array` out buffer across repeated reads; the getter writes into it and returns the same array.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [1, -2, 0.5]);
const out = new Float64Array(3);
const a = getAngularVelocity(world, body, out);
const b = getAngularVelocity(world, body, out);
assert.equal(a, out);
assert.equal(b, out);
assert.deepEqual(Array.from(out), [1, -2, 0.5]);
console.log(JSON.stringify(Array.from(out)), a === b);
```
**Out[3]=**
```text
[1,-2,0.5] true
```

In a 2-D world the out buffer needs only one component for the axial z value.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [5]);
const out = new Float64Array(1);
const spin = getAngularVelocity(world, body, out);
assert.equal(spin, out);
assert.equal(out[0], 5);
console.log(JSON.stringify(Array.from(spin)), out[0]);
```
**Out[4]=**
```text
[5] 5
```

### Properties and Relations

Without `out` each call returns a new array: mutating a returned value leaves the body unchanged, and later reads do not reflect it.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [1, -2, 0.5]);
const spin = getAngularVelocity(world, body);
spin[0] = 99;
const again = getAngularVelocity(world, body);
assert.deepEqual(again, [1, -2, 0.5]);
console.log(JSON.stringify(again));
```
**Out[5]=**
```text
[1,-2,0.5]
```

`applyTorque` and `applyAngularImpulse` change the spin at different times. The torque of 4 N m leaves the reading at 0 until the step. The impulse of 6 kg m^2/s adds 6 / 2 = 3 rad/s at the call. The 0.5 s step then adds 4 / 2 x 0.5 = 1 rad/s from the torque.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
applyTorque(world, body, [4]);
const afterTorque = getAngularVelocity(world, body);
applyAngularImpulse(world, body, [6]);
const afterImpulse = getAngularVelocity(world, body);
step(world, 0.5);
const afterStep = getAngularVelocity(world, body);
assert.ok(Math.abs(afterTorque[0]) < 1e-6);
assert.ok(Math.abs(afterImpulse[0] - 3) < 1e-6);
assert.ok(Math.abs(afterStep[0] - 4) < 1e-6);
console.log(JSON.stringify({ afterTorque, afterImpulse, afterStep }));
```
**Out[6]=**
```text
{"afterTorque":[0],"afterImpulse":[3],"afterStep":[4]}
```

Reading is unrestricted by body type, while setting is not: a static body reads as zeros, and `setAngularVelocity` rejects a non-zero value on it.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const spin = getAngularVelocity(world, body);
assert.deepEqual(spin, [0, 0, 0]);
console.log(JSON.stringify(spin));
try {
  setAngularVelocity(world, body, [1, 0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
[0,0,0]
RangeError: angularVelocity must be zero on a static body, which does not integrate velocity
```

### Possible Issues

An `out` array shorter than the component count is rejected instead of silently truncating.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const errorOf = (run) => {
  try {
    run();
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const message = errorOf(() => getAngularVelocity(world, body, new Float64Array(2)));
assert.equal(message, 'TypeError: angularVelocity needs an out array of length 3');
console.log(message);
```
**Out[8]=**
```text
TypeError: angularVelocity needs an out array of length 3
```

A removed body's handle is stale: `getAngularVelocity` throws instead of returning zeros.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
const errorOf = (run) => {
  try {
    run();
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const message = errorOf(() => getAngularVelocity(world, body));
assert.equal(message, 'RangeError: body handle 0 is not a live body in this world');
console.log(message);
```
**Out[9]=**
```text
RangeError: body handle 0 is not a live body in this world
```

A handle from another world is not always rejected. The first body of every new world has the same handle number, so a read from the wrong world returns 9 rad/s, the spin of the unrelated body there, and not the 4 rad/s of the intended body.

**In[10]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const spinner = addBody(a, { type: 'dynamic', mass: 1, angularVelocity: [4] });
const other = addBody(b, { type: 'dynamic', mass: 1, angularVelocity: [9] });
assert.equal(spinner, other);
const wrongWorld = getAngularVelocity(b, spinner);
const rightWorld = getAngularVelocity(a, spinner);
assert.equal(wrongWorld[0], 9);
assert.equal(rightWorld[0], 4);
console.log(JSON.stringify({ wrongWorld, rightWorld }));
```
**Out[10]=**
```text
{"wrongWorld":[9],"rightWorld":[4]}
```

## See Also

See [`setAngularVelocity`](setAngularVelocity.md) for the writing side of the same field, [`getLinearVelocity`](getLinearVelocity.md) for translational motion, [`applyAngularImpulse`](../dynamics/applyAngularImpulse.md) for changing the spin immediately at the call, [`applyTorque`](../dynamics/applyTorque.md) for changing it during the next step, and [`getRotation`](getRotation.md) for the pose it integrates.

[`setAngularVelocity`](setAngularVelocity.md) · [`getLinearVelocity`](getLinearVelocity.md) · [`applyTorque`](../dynamics/applyTorque.md) · [`applyAngularImpulse`](../dynamics/applyAngularImpulse.md) · [`getRotation`](getRotation.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L353`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L353)

<!-- END GENERATED -->
