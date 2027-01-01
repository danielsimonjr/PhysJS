[PhysJS Reference](../../index.md) / [World](index.md) / setSurfaceVelocity

# setSurfaceVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1181`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1181)

**Usage**

```ts
setSurfaceVelocity(world, handle, velocity)
```

`setSurfaceVelocity(world, handle, velocity)` gives the surface of a collider a velocity in m/s, as on a conveyor belt. Friction then drives the bodies on it, but the collider does not move.

## Import

```ts
import { setSurfaceVelocity } from '@danielsimonjr/physjs';
```

## Details

- `velocity` is in the local frame of the collider. It turns with the body and with the collider rotation.
- Only the part of the velocity along the contact surface has an effect. It acts through friction, so a contact without friction gives no drive.
- The value has 3 components in a 3-D world and 2 components in a 2-D world. The record stores 3 components.
- When both colliders have a surface velocity, the drive is the difference of the two.
- A zero vector stops the belt.
- A solid, enabled collider wakes its body and the bodies in contact with it. A sensor or a disabled collider wakes no body.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws a `RangeError`.

### TypeScript signatures

```ts
function setSurfaceVelocity(world: World, handle: ColliderHandle, velocity: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, getLinearVelocity, getPosition, setSurfaceVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A crate on a belt of 2 m/s gets the speed of the belt.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const belt = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'rectangle', halfExtents: [50, 0.5] }, density: 1 });
const crate = addBody(world, { type: 'dynamic', position: [0, 1] });
addCollider(world, crate, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
setSurfaceVelocity(world, belt, [2, 0]);
for (let i = 0; i < 120; i++) step(world, 1 / 60);
const speed = getLinearVelocity(world, crate)[0];
assert.ok(Math.abs(speed - 2) < 1e-6);
console.log(speed.toFixed(4));
```
**Out[1]=**
```text
2.0000
```

### Scope

In 3-D the vector has 3 components.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'box', halfExtents: [5, 0.5, 5] }, density: 1 });
setSurfaceVelocity(world, h, [0, 0, 3]);
const { surfaceVelocity } = getCollider(world, h);
assert.deepEqual(surfaceVelocity, [0, 0, 3]);
console.log(surfaceVelocity);
```
**Out[2]=**
```text
[0,0,3]
```

### Properties and Relations

The belt does not move. Its position stays `[0, 0]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [5, 0.5] }, density: 1 });
setSurfaceVelocity(world, h, [2, 0]);
step(world, 1);
const p = getPosition(world, body);
assert.deepEqual(p, [0, 0]);
console.log(p);
```
**Out[3]=**
```text
[0,0]
```

### Possible Issues

Without friction the belt does not drive the crate. The speed stays 0 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const belt = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'rectangle', halfExtents: [50, 0.5] }, density: 1, friction: 0 });
const crate = addBody(world, { type: 'dynamic', position: [0, 1] });
addCollider(world, crate, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
setSurfaceVelocity(world, belt, [2, 0]);
for (let i = 0; i < 60; i++) step(world, 1 / 60);
const speed = Math.abs(getLinearVelocity(world, crate)[0]);
assert.ok(speed < 1e-9);
console.log(speed.toFixed(4));
```
**Out[4]=**
```text
0.0000
```

A collider handle carries no world identity. A handle from world `a` drives the unrelated collider of world `b` at 1 m/s.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setSurfaceVelocity(b, ca, [1, 0]);
const values = [getCollider(a, ca).surfaceVelocity, getCollider(b, cb).surfaceVelocity];
assert.deepEqual(values, [undefined, [1, 0, 0]]);
console.log(String(values[0]), values[1]);
```
**Out[5]=**
```text
undefined [1,0,0]
```

## See Also

See [`setColliderMaterial`](setColliderMaterial.md) for the friction, [`setMaterialRules`](setMaterialRules.md) for its combination, and [`step`](step.md).

[`setColliderMaterial`](setColliderMaterial.md) · [`setMaterialRules`](setMaterialRules.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1181`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1181)

<!-- END GENERATED -->
