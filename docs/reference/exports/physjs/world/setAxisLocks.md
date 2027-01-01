[PhysJS Reference](../../index.md) / [World](index.md) / setAxisLocks

# setAxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L57)

**Usage**

```ts
setAxisLocks(world, body, locks, options?)
```

`setAxisLocks(world, body, locks, options?)` stops the motion of a body along or about selected world axes. The call replaces all earlier locks.

## Import

```ts
import { setAxisLocks } from '@danielsimonjr/physjs';
```

## Details

- `locks.translation` is an array of booleans, one for each world axis: 3 in 3-D, 2 in 2-D. `true` locks the axis.
- `locks.rotation` is `true` for all rotation, or an array of booleans: `[x, y, z]` in 3-D and `[z]` in 2-D.
- A part that you omit is free. An empty object removes all locks.
- The axes are world axes. They do not turn with the body.
- The velocity along each locked axis becomes zero at the call and stays zero. A torque or an angular impulse about a locked axis does not turn the body about a free axis. A force off the centre along a locked translation axis still gives its moment about a free rotation axis.
- The body wakes, and the stored contact impulses are cleared. `setBodyType` removes the locks, unless its `preserveLocks` option is `true`.
- An array of the wrong length, or a lock value that is not a boolean, throws a `RangeError`. An unknown field, an unknown option, or an `allowPrescribed` value that is not a boolean throws a `TypeError`.
- `options` is a `SetAxisLocksOptions` object. `options.allowPrescribed` is `false` by default, and a body that is not dynamic then throws a `RangeError` (`expected dynamic body`).
- With `allowPrescribed: true`, a static or kinematic body stores the locks. They act on the dynamic body after `setBodyType(world, body, "dynamic", { preserveLocks: true })`.
- The stored locks also act at once on a kinematic-velocity body: its velocity along or about a locked axis becomes zero and stays zero. They do not stop a kinematic-position body that moves to a target.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws `RangeError: body handle <h> is not a live body in this world`.

### TypeScript signatures

```ts
function setAxisLocks(world: World, body: BodyHandle, locks: AxisLocks, options?: SetAxisLocksOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyForceAtPoint, createWorld, getAngularVelocity, getAxisLocks, getLinearVelocity, getPosition, setAxisLocks, setBodyType, setKinematicTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Lock y in a 2-D world. Gravity does not move the body, and x stays free at 1 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0] });
setAxisLocks(world, body, { translation: [false, true] });
step(world, 1);
const p = getPosition(world, body);
assert.deepEqual(p, [1, 0]);
console.log(p);
```
**Out[1]=**
```text
[1,0]
```

### Scope

Lock two of the three rotation axes. Only the spin about y stays: `[0, 2, 0]` rad/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, angularVelocity: [1, 2, 3] });
setAxisLocks(world, body, { rotation: [true, false, true] });
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [0, 2, 0]);
console.log(w);
```
**Out[2]=**
```text
[0,2,0]
```

Store a lock on y while the body is static. When the body becomes dynamic with `preserveLocks: true`, its height stays 0 m. Without `preserveLocks` the lock is lost, and the body falls to -10 m in 1 s.

**In[3]:=**
```ts
const heightAfter = (options) => {
  const world = createWorld({ dims: 2, gravity: [0, -10] });
  const body = addBody(world, { type: 'static' });
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
  setAxisLocks(world, body, { translation: [false, true] }, { allowPrescribed: true });
  assert.deepEqual(getAxisLocks(world, body).translation, [false, true]);
  setBodyType(world, body, 'dynamic', options);
  step(world, 1);
  return getPosition(world, body)[1] + 0;
};
const heights = [heightAfter({ preserveLocks: true }), heightAfter()];
assert.deepEqual(heights, [0, -10]);
console.log(heights);
```
**Out[3]=**
```text
[0,-10]
```

### Properties and Relations

A character that cannot fall over. A force off the centre moves the body at 1 m/s but does not turn it.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
setAxisLocks(world, body, { rotation: true });
applyForceAtPoint(world, body, [1, 0], [0, 5]);
step(world, 1);
const motion = { v: getLinearVelocity(world, body), w: getAngularVelocity(world, body) };
assert.deepEqual(motion, { v: [1, 0], w: [0] });
console.log(motion);
```
**Out[4]=**
```text
{"v":[1,0],"w":[0]}
```

On a kinematic-velocity body the locks act at once. A lock on x changes the velocity from `[1, 2]` to `[0, 2]` m/s, and the body is at `[0, 2]` after 1 s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 2] });
setAxisLocks(world, lift, { translation: [true, false] }, { allowPrescribed: true });
const v = getLinearVelocity(world, lift);
step(world, 1);
const p = getPosition(world, lift);
assert.deepEqual([v, p], [[0, 2], [0, 2]]);
console.log(v, p);
```
**Out[5]=**
```text
[0,2] [0,2]
```

### Possible Issues

The call replaces the old locks. The second call frees the translation.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { translation: [true, true] });
setAxisLocks(world, body, { rotation: true });
const locks = getAxisLocks(world, body);
assert.deepEqual(locks, { translation: [false, false], rotation: true });
console.log(locks);
```
**Out[6]=**
```text
{"translation":[false,false],"rotation":true}
```

Without `allowPrescribed: true`, each of the 3 types that are not dynamic throws, and no lock is stored.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const types = ['static', 'kinematic-position', 'kinematic-velocity'];
const messages = types.map((type) => {
  const body = addBody(world, { type });
  let message = '';
  try {
    setAxisLocks(world, body, { rotation: true });
  } catch (error) {
    message = error.name + ': ' + error.message;
  }
  assert.equal(getAxisLocks(world, body).rotation, false);
  return message;
});
assert.deepEqual(messages, Array(3).fill('RangeError: expected dynamic body'));
console.log(messages.length, messages[0]);
```
**Out[7]=**
```text
3 RangeError: expected dynamic body
```

A lock does not stop a kinematic target. The body has a lock on x, but it still moves to the target `[1, 1]`.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
setAxisLocks(world, lift, { translation: [true, false] }, { allowPrescribed: true });
setKinematicTarget(world, lift, [1, 1]);
step(world, 1);
const p = getPosition(world, lift);
assert.deepEqual(p, [1, 1]);
console.log(p);
```
**Out[8]=**
```text
[1,1]
```

A handle carries no world identity. The handle from world `a` locks the unrelated first body of world `b`.

**In[9]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setAxisLocks(b, fromA, { rotation: true });
const locks = [getAxisLocks(a, fromA).rotation, getAxisLocks(b, other).rotation];
assert.deepEqual(locks, [false, true]);
console.log(locks);
```
**Out[9]=**
```text
[false,true]
```

## See Also

See [`getAxisLocks`](getAxisLocks.md), [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) for the response with locks, [`setBodyType`](setBodyType.md), and [`setMassProperties`](setMassProperties.md).

[`getAxisLocks`](getAxisLocks.md) · [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`setBodyType`](setBodyType.md) · [`setMassProperties`](setMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L57)

<!-- END GENERATED -->
