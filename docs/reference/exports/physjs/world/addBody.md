[PhysJS Reference](../../index.md) / [World](index.md) / addBody

# addBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L125)

**Usage**

```ts
addBody(world, descriptor)
```

`addBody(world, descriptor)` adds a rigid body to `world` and returns its handle.

## Import

```ts
import { addBody } from '@danielsimonjr/physjs';
```

## Details

- `type` is required: `"static"`, `"dynamic"`, `"kinematic-position"` or `"kinematic-velocity"`.
- `position` (m), `linearVelocity` (m/s) and `angularVelocity` (rad/s) are 0 by default. In 3-D they have 3 components. In 2-D they are `[x, y]`, `[vx, vy]` and `[w]`.
- `rotation` is a quaternion `[w, x, y, z]` in 3-D, which is normalized. The default is `[1, 0, 0, 0]`. In 2-D it is `[angle]` about +z in radians.
- `mass` (kg) and `inertia` (kg m^2, principal moments) are `Infinity` by default. Only a dynamic body uses them. A mass-bearing collider replaces them.
- `inertiaTensor` gives the full inertia about the centre of mass in the authored body frame, for a 3-D world: 9 numbers, row by row, in kg m^2. It replaces `inertia`, and both together throw a `RangeError`. A tensor that is not symmetric or not positive semidefinite also throws a `RangeError`. On a body that is not dynamic, the tensor is checked but not used.
- The function changes the tensor to principal moments. `getRotation` then gives the principal axes, and `getBodyOriginPose` gives the authored rotation. A torque cannot turn the body about an axis in which the tensor has no inertia.
- `getBodyMassProperties` gives the authored tensor of a dynamic body, made symmetric, as `rawInertiaTensor`. A body with `inertia` does not have this property.
- `linearDamping` and `angularDamping` (1/s) are 0 by default, and `gravityScale` is 1.
- `enabled: false` adds a paused body. `massFrame: "automatic"` lets the solver frame of a dynamic or kinematic-position body follow the centre of mass of the colliders. A static or kinematic-velocity body keeps the setting, and it acts after `setBodyType` changes the body to dynamic or kinematic-position. An `inertiaTensor` with turned principal axes has the same effect on a dynamic body.
- The complete descriptor is checked first. A rejected descriptor leaves the world unchanged. An unknown field throws a `TypeError`, and an unknown type throws a `RangeError`.
- A static or kinematic-position body accepts only a zero velocity, linear and angular. Another velocity throws a `RangeError`, because the step does not move these bodies by their velocity.
- The handle is a number with a slot index and a generation. It names a body of `world` and holds no world identity, so use it only with `world`.

### TypeScript signatures

```ts
function addBody(world: World, descriptor: BodyDescriptor): BodyHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, bodyCount, createWorld, getBodyMassProperties, getBodyOriginPose, getBodyType, getLinearVelocity, getMass, getPosition, getRotation, step, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Add a ball of 2 kg at a height of 5 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(world, { type: 'dynamic', mass: 2, position: [0, 5] });
const result = { mass: getMass(world, ball), position: getPosition(world, ball) };
assert.deepEqual(result, { mass: 2, position: [0, 5] });
console.log(result);
```
**Out[1]=**
```text
{"mass":2,"position":[0,5]}
```

### Scope

In 3-D the rotation is a quaternion and is normalized. `[2, 0, 0, 0]` becomes `[1, 0, 0, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', rotation: [2, 0, 0, 0] });
const q = getRotation(world, body).map((x) => x + 0);
assert.deepEqual(q, [1, 0, 0, 0]);
console.log(q);
```
**Out[2]=**
```text
[1,0,0,0]
```

In 2-D the rotation is one angle. A turn of pi/2 moves the body x axis to world y.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', rotation: [Math.PI / 2] });
const tip = worldPoint(world, body, [1, 0]);
assert.ok(Math.abs(tip[0]) < 1e-12 && Math.abs(tip[1] - 1) < 1e-12);
console.log(tip.map((x) => Math.abs(x).toFixed(6)));
```
**Out[3]=**
```text
["0.000000","1.000000"]
```

Give the full tensor of a 3-D body. The principal moments are 1, 2 and 4 kg m^2, and `rawInertiaTensor` gives the 3 authored rows. The authored rotation stays `[1, 0, 0, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, inertiaTensor: [1, 0, 0, 0, 3, 1, 0, 1, 3] });
const { rawInertiaTensor, principalInertia } = getBodyMassProperties(world, body);
const moments = principalInertia.toSorted((a, b) => a - b);
const { rotation } = getBodyOriginPose(world, body);
assert.deepEqual(rawInertiaTensor, [[1, 0, 0], [0, 3, 1], [0, 1, 3]]);
assert.ok([1, 2, 4].every((x, i) => Math.abs(moments[i] - x) < 1e-9));
assert.ok([1, 0, 0, 0].every((x, i) => Math.abs(rotation[i] - x) < 1e-12));
console.log(rawInertiaTensor, moments.map((x) => x.toFixed(6)));
```
**Out[4]=**
```text
[[1,0,0],[0,3,1],[0,1,3]] ["1.000000","2.000000","4.000000"]
```

### Properties and Relations

The kinematic body moves by its velocity of 3 m/s and ignores gravity. After 1 s it is at `[3, 0]`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const lift = addBody(world, { type: 'kinematic-velocity', linearVelocity: [3, 0] });
step(world, 1);
const p = getPosition(world, lift);
assert.deepEqual(p, [3, 0]);
console.log(p);
```
**Out[5]=**
```text
[3,0]
```

### Possible Issues

A dynamic body without a mass and without a collider has infinite mass. A force and gravity do not move it: both velocity components stay 0 m/s.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic' });
applyForce(world, body, [1000, 0]);
step(world, 1);
const result = [getMass(world, body), ...getLinearVelocity(world, body).map((x) => x + 0)];
assert.deepEqual(result, [Infinity, 0, 0]);
console.log(result.map(String));
```
**Out[6]=**
```text
["Infinity","0","0"]
```

A spelling error in a field throws, and the number of bodies stays 0.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
let name = '';
try {
  addBody(world, { type: 'dynamic', masss: 1 });
} catch (error) {
  name = error.name;
}
const count = bodyCount(world);
assert.equal(name, 'TypeError');
assert.equal(count, 0);
console.log(name, count);
```
**Out[7]=**
```text
TypeError 0
```

A handle carries no world identity. The first body of each new world has the handle 0, so a handle from world `a` is valid in world `b` by chance.

**In[8]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const fromB = addBody(b, { type: 'dynamic', mass: 1 });
const type = getBodyType(b, fromA);
assert.deepEqual([fromA, fromB], [0, 0]);
assert.equal(type, 'dynamic');
console.log([fromA, fromB], type);
```
**Out[8]=**
```text
[0,0] dynamic
```

## See Also

See [`addCollider`](addCollider.md) to give the body a shape and a mass, [`removeBody`](removeBody.md), [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) for the types, and [`createWorld`](createWorld.md).

[`addCollider`](addCollider.md) · [`removeBody`](removeBody.md) · [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) · [`createWorld`](createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L125)

<!-- END GENERATED -->
