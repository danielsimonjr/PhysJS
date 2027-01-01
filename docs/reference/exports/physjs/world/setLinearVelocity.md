[PhysJS Reference](../../index.md) / [World](index.md) / setLinearVelocity

# setLinearVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:359`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L359)

**Usage**

```ts
setLinearVelocity(world, handle, value)
```

`setLinearVelocity(world, handle, value)` sets the world velocity of the position of a body, in m/s, and wakes the body. For a dynamic body, this is the velocity of the centre of mass.

## Import

```ts
import { setLinearVelocity } from '@danielsimonjr/physjs';
```

## Details

- `value` is `[vx, vy, vz]` in a 3-D world and `[vx, vy]` in a 2-D world. It replaces the old velocity.
- The body can be dynamic or kinematic-velocity.
- A static or kinematic-position body accepts only a zero velocity, linear and angular. Another velocity throws a `RangeError`, because the step does not move these bodies by their velocity.
- A locked translation axis stays at zero velocity.
- The spin does not change.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`. The body does not change in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setLinearVelocity(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getLinearVelocity, getPosition, setAxisLocks, setLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A body with 2 m/s moves 1 m in 0.5 s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [2, 0]);
step(world, 0.5);
const p = getPosition(world, body);
assert.deepEqual(p, [1, 0]);
console.log(p);
```
**Out[1]=**
```text
[1,0]
```

### Scope

Drive a kinematic platform at 1 m/s in 3-D.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const lift = addBody(world, { type: 'kinematic-velocity' });
setLinearVelocity(world, lift, [0, 1, 0]);
step(world, 2);
const p = getPosition(world, lift);
assert.deepEqual(p, [0, 2, 0]);
console.log(p);
```
**Out[2]=**
```text
[0,2,0]
```

### Properties and Relations

A lock on x keeps that component at 0. The result is `[0, 5]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { translation: [true, false] });
setLinearVelocity(world, body, [5, 5]);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [0, 5]);
console.log(v);
```
**Out[3]=**
```text
[0,5]
```

### Possible Issues

A static body does not accept a velocity.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
let message = '';
try {
  setLinearVelocity(world, wall, [1, 0]);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: linearVelocity must be zero on a static body, which does not integrate velocity');
console.log(message);
```
**Out[4]=**
```text
RangeError: linearVelocity must be zero on a static body, which does not integrate velocity
```

A handle carries no world identity. The handle from world `a` sets the velocity of the unrelated first body of world `b` to 6 m/s.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setLinearVelocity(b, fromA, [6, 0]);
const v = [getLinearVelocity(a, fromA)[0], getLinearVelocity(b, other)[0]];
assert.deepEqual(v, [0, 6]);
console.log(v);
```
**Out[5]=**
```text
[0,6]
```

## See Also

See [`getLinearVelocity`](getLinearVelocity.md), [`setAngularVelocity`](setAngularVelocity.md), [`applyImpulse`](../dynamics/applyImpulse.md) to change the velocity by an impulse, and [`setKinematicTarget`](setKinematicTarget.md).

[`getLinearVelocity`](getLinearVelocity.md) · [`setAngularVelocity`](setAngularVelocity.md) · [`applyImpulse`](../dynamics/applyImpulse.md) · [`setKinematicTarget`](setKinematicTarget.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L359`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L359)

<!-- END GENERATED -->
