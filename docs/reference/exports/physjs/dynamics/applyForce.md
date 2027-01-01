[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyForce

# applyForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/loads.ts#L54)

**Usage**

```ts
applyForce(world, body, force)
```

`applyForce(world, body, force)` adds the world-frame force `force`, in newtons, to the force accumulator of `body`. The next `step` of an enabled body applies the sum at the centre of mass and then resets it to zero.

## Import

```ts
import { applyForce } from '@danielsimonjr/physjs';
```

## Details

- `force` is `[fx, fy, fz]` in a 3-D world and `[fx, fy]` in a 2-D world. An array or a numeric typed array is accepted.
- The step adds `force / mass` to the linear acceleration together with gravity. With the default integrator, the force adds `(force / mass) dt` to the velocity in one step of `dt`, before damping, axis locks, joints and contacts.
- Repeated calls before one step add up. The force acts for one step only. Call the function again for each step, or use `setPersistentLoad` for a force that stays.
- The force acts through the centre of mass, so it gives no torque. There is one exception: a collider or additional-mass edit before the step can move the centre of a body with `massFrame: "automatic"`. The engine then adds the moment of the stored force about the new centre. Use `applyForceAtPoint` for a force with a moment arm.
- Only a dynamic body responds. The call is accepted for a static or kinematic body, and the step ignores the value and clears it.
- A sleeping body wakes, and a `wake` event is queued.
- A disabled body keeps its accumulated force until it is enabled again and a step uses it.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`. The accumulator does not change in these cases. The function does not check the sum of finite forces, which can overflow to `Infinity`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function applyForce(world: World, handle: BodyHandle, load: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyForce, createWorld, getAngularVelocity, getLinearVelocity, getPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A force of 6 N on a mass of 2 kg for 0.5 s gives 1.5 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
applyForce(world, body, [6, 0, 0]);
step(world, 0.5);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [1.5, 0, 0]);
console.log(v);
```
**Out[1]=**
```text
[1.5,0,0]
```

### Scope

In a 2-D world the force has 2 components. Two calls before the step add up to `[4, 2]` N.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyForce(world, body, [3, 0]);
applyForce(world, body, new Float64Array([1, 2]));
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [4, 2]);
console.log(v);
```
**Out[2]=**
```text
[4,2]
```

### Properties and Relations

The force lasts for one step. A second step without a call keeps the velocity at 1 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyForce(world, body, [1, 0]);
step(world, 1);
const first = getLinearVelocity(world, body);
step(world, 1);
const second = getLinearVelocity(world, body);
assert.deepEqual([first, second], [[1, 0], [1, 0]]);
console.log({ first, second });
```
**Out[3]=**
```text
{"first":[1,0],"second":[1,0]}
```

A force of `mass * 10` upward balances a gravity of 10 m/s^2, so the body stays at rest.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 3 });
applyForce(world, body, [0, 30]);
step(world, 0.1);
const v = getLinearVelocity(world, body);
assert.ok(v.every((x) => Math.abs(x) < 1e-12));
console.log(v.map((x) => x.toFixed(6)));
```
**Out[4]=**
```text
["0.000000","0.000000"]
```

### Possible Issues

A static body accepts the call without an error and does not move.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static' });
applyForce(world, wall, [1000, 0]);
step(world, 0.1);
const p = getPosition(world, wall);
assert.deepEqual(p, [0, 0]);
console.log(p);
```
**Out[5]=**
```text
[0,0]
```

A handle carries no world identity. A handle from world `a` pushes the unrelated first body of world `b` to 5 m/s.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
applyForce(b, fromA, [5, 0]);
step(b, 1);
const v = getLinearVelocity(b, other);
assert.deepEqual(v, [5, 0]);
console.log(v);
```
**Out[6]=**
```text
[5,0]
```

Two forces of 1e308 N are each finite, but their sum is not. The calls do not throw, and the step gives an infinite velocity.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyForce(world, body, [1e308, 0]);
applyForce(world, body, [1e308, 0]);
step(world, 1);
const vx = getLinearVelocity(world, body)[0];
assert.equal(vx, Infinity);
console.log(String(vx));
```
**Out[7]=**
```text
Infinity
```

A second collider moves the centre of this automatic body from `[0, 0]` to `[2, 0]` before the step. The stored force then has an arm, and the body gets a spin of -0.707355 rad/s.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
applyForce(world, body, [0, 10]);
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, offset: [4, 0], density: 1 });
const centre = getPosition(world, body);
step(world, 1);
const w = getAngularVelocity(world, body)[0];
assert.deepEqual(centre, [2, 0]);
assert.ok(Math.abs(w - -0.707355) < 1e-6);
console.log(w.toFixed(6));
```
**Out[8]=**
```text
-0.707355
```

## See Also

See [`applyForceAtPoint`](applyForceAtPoint.md) for a force with a moment arm, [`applyTorque`](applyTorque.md) for a pure moment, [`applyImpulse`](applyImpulse.md) for an immediate change of velocity, [`setPersistentLoad`](setPersistentLoad.md) for a force that stays, and [`step`](../world/step.md).

[`applyForceAtPoint`](applyForceAtPoint.md) · [`applyTorque`](applyTorque.md) · [`applyImpulse`](applyImpulse.md) · [`setPersistentLoad`](setPersistentLoad.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/loads.ts#L54)

<!-- END GENERATED -->
