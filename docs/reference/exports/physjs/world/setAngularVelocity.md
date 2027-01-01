[PhysJS Reference](../../index.md) / [World](index.md) / setAngularVelocity

# setAngularVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:361`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L361)

**Usage**

```ts
setAngularVelocity(world, handle, value)
```

`setAngularVelocity(world, handle, value)` sets the world angular velocity of a body, in rad/s, and wakes the body.

## Import

```ts
import { setAngularVelocity } from '@danielsimonjr/physjs';
```

## Details

- `value` is the world vector `[wx, wy, wz]` in 3-D and `[w]` about +z in 2-D. The direction of the vector is the axis of the turn, by the right-hand rule.
- The vector is in the world frame, not in the body frame.
- The body can be dynamic or kinematic-velocity.
- A static or kinematic-position body accepts only a zero velocity, linear and angular. Another velocity throws a `RangeError`, because the step does not move these bodies by their velocity.
- A locked rotation axis stays at zero spin.
- The default integrator keeps the world angular velocity of a free body constant. It has no gyroscopic term.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`. The body does not change in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setAngularVelocity(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getAngularVelocity, getRotation, setAngularVelocity, setAxisLocks, step, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

A spin of 2 rad/s for 0.5 s turns the body by 1 rad.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [2]);
step(world, 0.5);
const [angle] = getRotation(world, body);
assert.ok(Math.abs(angle - 1) < 1e-12);
console.log(angle.toFixed(6));
```
**Out[1]=**
```text
1.000000
```

### Scope

In 3-D, pi/2 rad/s about x for 1 s moves the body y axis to world z.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [Math.PI / 2, 0, 0]);
step(world, 1);
const tip = worldPoint(world, body, [0, 1, 0]);
assert.ok(Math.abs(tip[0]) < 1e-12 && Math.abs(tip[1]) < 1e-12 && Math.abs(tip[2] - 1) < 1e-12);
console.log(tip.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
["0.000000","0.000000","1.000000"]
```

### Properties and Relations

A lock on the rotation keeps the spin at 0 rad/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: true });
setAngularVelocity(world, body, [3]);
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [0]);
console.log(w);
```
**Out[3]=**
```text
[0]
```

### Possible Issues

A 2-D world needs an array with 1 number. A plain number throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
let message = '';
try {
  setAngularVelocity(world, body, 3);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'TypeError: angularVelocity must be an array of 1 numbers; got 3');
console.log(message);
```
**Out[4]=**
```text
TypeError: angularVelocity must be an array of 1 numbers; got 3
```

A handle carries no world identity. The handle from world `a` spins the unrelated first body of world `b` at 6 rad/s.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setAngularVelocity(b, fromA, [6]);
const w = [getAngularVelocity(a, fromA)[0], getAngularVelocity(b, other)[0]];
assert.deepEqual(w, [0, 6]);
console.log(w);
```
**Out[5]=**
```text
[0,6]
```

## See Also

See [`getAngularVelocity`](getAngularVelocity.md), [`setLinearVelocity`](setLinearVelocity.md), [`applyAngularImpulse`](../dynamics/applyAngularImpulse.md), and [`setRotation`](setRotation.md) for a jump.

[`getAngularVelocity`](getAngularVelocity.md) · [`setLinearVelocity`](setLinearVelocity.md) · [`applyAngularImpulse`](../dynamics/applyAngularImpulse.md) · [`setRotation`](setRotation.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L361`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L361)

<!-- END GENERATED -->
