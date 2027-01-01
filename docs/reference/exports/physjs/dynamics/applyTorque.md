[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyTorque

# applyTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/loads.ts#L56)

**Usage**

```ts
applyTorque(world, body, torque)
```

`applyTorque(world, body, torque)` adds the world-frame torque `torque`, in N m, to the torque accumulator of `body`. The next `step` of an enabled body applies the sum and then resets it to zero.

## Import

```ts
import { applyTorque } from '@danielsimonjr/physjs';
```

## Details

- `torque` is `[tx, ty, tz]` in a 3-D world. In a 2-D world it is `[tz]`, the moment about +z. A positive value turns the body counterclockwise, from +x toward +y.
- The angular acceleration is `R I^-1 R^T torque`, in rad/s^2. `R` is the orientation of the body and `I` holds the principal moments in the body frame.
- Repeated calls before one step add up. The torque acts for one step only. A disabled body keeps its accumulated torque until it is enabled again and a step uses it.
- Locked rotation axes are removed from the torque and from the response. Fully locked rotation gives no response.
- Only a dynamic body responds. A torque does not change the spin of a dynamic body with infinite inertia. Infinite inertia is the default when no collider and no `inertia` value supplies the moments.
- The default integrator has no gyroscopic term.
- A sleeping body wakes, and a `wake` event is queued.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`. The function does not check the sum of finite torques, which can overflow to `Infinity`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function applyTorque(world: World, handle: BodyHandle, load: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyAngularImpulse, applyTorque, createWorld, getAngularVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A torque of 4 N m on a moment of 2 kg m^2 for 0.5 s gives 1 rad/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
applyTorque(world, body, [4]);
step(world, 0.5);
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [1]);
console.log(w);
```
**Out[1]=**
```text
[1]
```

### Scope

In 3-D each principal moment divides its own component when the body frame is aligned with the world: `[1, 1, 1]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
applyTorque(world, body, [1, 2, 4]);
step(world, 1);
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [1, 1, 1]);
console.log(w);
```
**Out[2]=**
```text
[1,1,1]
```

### Properties and Relations

The torque is a world vector. A turn of pi/2 about z puts the body x axis (moment 1 kg m^2) on world y, so a world y torque of 2 N m gives 2 rad/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const half = Math.PI / 4;
const body = addBody(world, {
  type: 'dynamic',
  mass: 1,
  inertia: [1, 2, 4],
  rotation: [Math.cos(half), 0, 0, Math.sin(half)],
});
applyTorque(world, body, [0, 2, 0]);
step(world, 1);
const w = getAngularVelocity(world, body);
assert.ok(Math.abs(w[1] - 2) < 1e-9 && Math.abs(w[0]) < 1e-9 && Math.abs(w[2]) < 1e-9);
console.log(w.map((x) => Math.abs(x).toFixed(6)));
```
**Out[3]=**
```text
["0.000000","2.000000","0.000000"]
```

A torque that acts for 1 s equals an angular impulse of the same size: both give 3 rad/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [2], position: [9, 0] });
applyTorque(world, a, [6]);
applyAngularImpulse(world, b, [6]);
step(world, 1);
const spins = [getAngularVelocity(world, a), getAngularVelocity(world, b)];
assert.deepEqual(spins, [[3], [3]]);
console.log(spins);
```
**Out[4]=**
```text
[[3],[3]]
```

### Possible Issues

A body that has a mass but no inertia value and no collider has infinite moments. The torque gives 0 rad/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyTorque(world, body, [100]);
step(world, 1);
const w = getAngularVelocity(world, body);
assert.equal(w[0], 0);
console.log(w);
```
**Out[5]=**
```text
[0]
```

A handle carries no world identity. A handle from world `a` spins the unrelated first body of world `b` to 7 rad/s.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1, inertia: [1] });
const other = addBody(b, { type: 'dynamic', mass: 1, inertia: [1] });
applyTorque(b, fromA, [7]);
step(b, 1);
const w = getAngularVelocity(b, other);
assert.deepEqual(w, [7]);
console.log(w);
```
**Out[6]=**
```text
[7]
```

Two torques of 1e308 N m are each finite, but their sum is not. The calls do not throw. The next `step` throws.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyTorque(world, body, [1e308]);
applyTorque(world, body, [1e308]);
assert.throws(() => step(world, 1), /quaternion must be finite/);
console.log('step threw');
```
**Out[7]=**
```text
step threw
```

## See Also

See [`applyForce`](applyForce.md) for a force at the centre of mass, [`applyForceAtPoint`](applyForceAtPoint.md) for a force with a moment arm, [`applyAngularImpulse`](applyAngularImpulse.md) for an immediate change of spin, and [`setPersistentLoad`](setPersistentLoad.md) for a torque that stays.

[`applyForce`](applyForce.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`setPersistentLoad`](setPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/loads.ts#L56)

<!-- END GENERATED -->
