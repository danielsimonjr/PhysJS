[PhysJS Reference](../../index.md) / [World](index.md) / setAxisLocks

# setAxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L36)

**Usage**

```ts
setAxisLocks(world, body, locks)
```

`setAxisLocks(world, body, locks)` stops the motion of a dynamic body along or about selected world axes. The call replaces all earlier locks.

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
- The body wakes, and the stored contact impulses are cleared. `setBodyType` removes the locks.
- An array of the wrong length, or a value that is not a boolean, throws a `RangeError`. An unknown field throws a `TypeError`.
- A body that is not dynamic throws a `RangeError` (`expected dynamic body`).
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setAxisLocks(world: World, body: BodyHandle, locks: AxisLocks): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForceAtPoint, createWorld, getAngularVelocity, getAxisLocks, getLinearVelocity, getPosition, setAxisLocks, step } from '@danielsimonjr/physjs';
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

### Properties and Relations

A character that cannot fall over. A force off the centre moves the body at 1 m/s but does not turn it.

**In[3]:=**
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
**Out[3]=**
```text
{"v":[1,0],"w":[0]}
```

### Possible Issues

The call replaces the old locks. The second call frees the translation.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { translation: [true, true] });
setAxisLocks(world, body, { rotation: true });
const locks = getAxisLocks(world, body);
assert.deepEqual(locks, { translation: [false, false], rotation: true });
console.log(locks);
```
**Out[4]=**
```text
{"translation":[false,false],"rotation":true}
```

A handle carries no world identity. The handle from world `a` locks the unrelated first body of world `b`.

**In[5]:=**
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
**Out[5]=**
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
- Source [`functions/src/world/mobility.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L36)

<!-- END GENERATED -->
