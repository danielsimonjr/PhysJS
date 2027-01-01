[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyRayWheel

# applyRayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:575`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/controller.ts#L575)

**Usage**

```ts
applyRayWheel(world, chassis, wheel)
```

`applyRayWheel(world, chassis, wheel)` computes the suspension and tyre force of one wheel with a ray, and adds it to the loads of the chassis for the next step. It returns the wheel contact, or `undefined` when the wheel does not touch.

## Import

```ts
import { applyRayWheel } from '@danielsimonjr/physjs';
```

## Details

- The ray starts at `anchor` and goes along `direction`, both in the body frame of the chassis. Its length is `radius + restLength`, in metres.
- The compression is `min(restLength, radius + restLength - distance)`. The normal load is `max(0, stiffness * compression - damping * speed)`, in N, where `speed` is the speed of the chassis away from the road.
- The traction is `drive - brake * rolling speed` along the wheel and `-cornering * side speed` across it. Its total is limited to `friction * normal load`.
- The force acts at the contact point, so it also turns the chassis. When the road body is dynamic, it gets the opposite force.
- The next step of the enabled chassis uses the load and then clears it. Call the function for each wheel before each `step`.
- The result has the ray `hit`, the `compression` in m, the `normalLoad` in N, and the world `force` in N.
- The chassis must be an enabled dynamic body of a 3-D world, or the call throws a `RangeError`. A scalar that is out of range or axes that are not valid also throw a `RangeError`. A vector of the wrong length or type throws a `TypeError`. No load is added in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function applyRayWheel(world: World, chassis: BodyHandle, wheel: RayWheel): WheelContact | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyRayWheel, createWorld, getLinearVelocity, previewRayWheel, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

The wheel is compressed by 0.1 m. With a stiffness of 1000 N/m the normal load is 100 N.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0], radius: 0.3, restLength: 0.8, stiffness: 1000, damping: 0, friction: 1, cornering: 0 };
const contact = applyRayWheel(world, chassis, wheel);
assert.ok(Math.abs(contact.compression - 0.1) < 1e-9);
assert.ok(Math.abs(contact.normalLoad - 100) < 1e-6);
console.log(contact.compression.toFixed(6), contact.normalLoad.toFixed(4));
```
**Out[1]=**
```text
0.100000 100.0000
```

### Scope

A drive force of 50 N is below the friction limit of 100 N, so it is applied in full. A drive of 500 N is limited to 100 N.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0], radius: 0.3, restLength: 0.8, stiffness: 1000, damping: 0, friction: 1, cornering: 0 };
const low = previewRayWheel(world, chassis, { ...wheel, drive: 50 }).force[0];
const high = applyRayWheel(world, chassis, { ...wheel, drive: 500 }).force[0];
assert.ok(Math.abs(low - 50) < 1e-6 && Math.abs(high - 100) < 1e-6);
console.log(low.toFixed(4), high.toFixed(4));
```
**Out[2]=**
```text
50.0000 100.0000
```

### Properties and Relations

The step uses the load. A chassis of 1 kg gets (100 - 10) * 0.01 = 0.9 m/s upward in a step of 0.01 s.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0], radius: 0.3, restLength: 0.8, stiffness: 1000, damping: 0, friction: 1, cornering: 0 };
applyRayWheel(world, chassis, wheel);
step(world, 0.01);
const vy = getLinearVelocity(world, chassis)[1];
assert.ok(Math.abs(vy - 0.9) < 1e-6);
console.log(vy.toFixed(6));
```
**Out[3]=**
```text
0.900000
```

`previewRayWheel` gives the same contact and adds no load. Only gravity acts: -0.1 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0], radius: 0.3, restLength: 0.8, stiffness: 1000, damping: 0, friction: 1, cornering: 0 };
const { normalLoad } = previewRayWheel(world, chassis, wheel);
step(world, 0.01);
const vy = getLinearVelocity(world, chassis)[1];
assert.ok(Math.abs(normalLoad - 100) < 1e-6 && Math.abs(vy + 0.1) < 1e-9);
console.log(normalLoad.toFixed(4), vy.toFixed(6));
```
**Out[4]=**
```text
100.0000 -0.100000
```

### Possible Issues

A wheel in the air returns `undefined` and adds no load.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0], radius: 0.3, restLength: 0.8, stiffness: 1000, damping: 0, friction: 1, cornering: 0 };
setPosition(world, chassis, [0, 5, 0]);
const contact = applyRayWheel(world, chassis, wheel);
assert.equal(contact, undefined);
console.log(contact === undefined);
```
**Out[5]=**
```text
true
```

A handle carries no world identity. The chassis handle of this world loads the unrelated second body of another world with 100 N.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0], radius: 0.3, restLength: 0.8, stiffness: 1000, damping: 0, friction: 1, cornering: 0 };
const other = createWorld({ dims: 3, gravity: [0, 0, 0] });
addCollider(other, addBody(other, { type: 'static', position: [0, -0.5, 0] }), { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const bystander = addBody(other, { type: 'dynamic', mass: 1, position: [0, 1, 0] });
applyRayWheel(other, chassis, wheel);
step(other, 0.01);
const vy = getLinearVelocity(other, bystander)[1];
assert.equal(chassis, bystander);
assert.ok(Math.abs(vy - 1) < 1e-6);
console.log(vy.toFixed(6));
```
**Out[6]=**
```text
1.000000
```

## See Also

See [`previewRayWheel`](previewRayWheel.md) for the same result without a load, [`createRayVehicle`](createRayVehicle.md) for a controller with impulses, and [`applyForceAtPoint`](applyForceAtPoint.md).

[`previewRayWheel`](previewRayWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`applyForceAtPoint`](applyForceAtPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L575`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/controller.ts#L575)

<!-- END GENERATED -->
