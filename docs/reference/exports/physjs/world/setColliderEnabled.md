[PhysJS Reference](../../index.md) / [World](index.md) / setColliderEnabled

# setColliderEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:995`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L995)

**Usage**

```ts
setColliderEnabled(world, handle, enabled)
```

`setColliderEnabled(world, handle, enabled)` includes or excludes one collider from contacts, overlap events and scene queries. The collider keeps its handle and its mass.

## Import

```ts
import { setColliderEnabled } from '@danielsimonjr/physjs';
```

## Details

- A disabled collider still contributes its mass and inertia to the body. Use `contributesMass: false` or `removeCollider` to change the mass.
- An enabled solid collider wakes its body, and the bodies in contact with it, when it is disabled. When it is enabled again, its body wakes. A sensor wakes no body.
- The stored contact impulses of the collider are cleared, so an enabled collider starts a contact without a warm start.
- A pair that had a begin event gets its `contactEnd` or `sensorEnd` event from the next `step`.
- `setBodyEnabled` pauses the complete body. This function changes one collider only.
- A value that is not a boolean throws a `TypeError`.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws a `RangeError`.

### TypeScript signatures

```ts
function setColliderEnabled(world: World, handle: ColliderHandle, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, findContacts, getCollider, getLinearVelocity, getMass, raycast, setColliderEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A disabled collider has no contacts. The number of contacts changes from 1 to 0.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
const before = findContacts(world).length;
setColliderEnabled(world, b, false);
const after = findContacts(world).length;
assert.deepEqual([before, after], [1, 0]);
console.log([before, after]);
```
**Out[1]=**
```text
[1,0]
```

### Scope

A ray passes through a disabled collider. After it is enabled again, the ray hits it at 4 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static', position: [5, 0] }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderEnabled(world, h, false);
const missed = raycast(world, [0, 0], [1, 0]);
setColliderEnabled(world, h, true);
const { distance } = raycast(world, [0, 0], [1, 0]);
assert.equal(missed, undefined);
assert.ok(Math.abs(distance - 4) < 1e-9);
console.log(missed === undefined, distance.toFixed(6));
```
**Out[2]=**
```text
true 4.000000
```

### Properties and Relations

The mass stays 1 kg.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
setColliderEnabled(world, h, false);
const mass = getMass(world, body);
assert.equal(mass, 1);
console.log(mass);
```
**Out[3]=**
```text
1
```

### Possible Issues

A body whose floor is disabled falls. After 1 step of 0.1 s with gravity 10 m/s^2 its speed is 1 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const floor = addCollider(world, addBody(world, { type: 'static', position: [0, -1] }), { shape: { type: 'rectangle', halfExtents: [5, 0.5] }, density: 1 });
const crate = addBody(world, { type: 'dynamic' });
addCollider(world, crate, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
setColliderEnabled(world, floor, false);
step(world, 0.1);
const v = getLinearVelocity(world, crate)[1];
assert.ok(Math.abs(v + 1) < 1e-12);
console.log(v.toFixed(6));
```
**Out[4]=**
```text
-1.000000
```

A collider handle carries no world identity. A handle from world `a` disables the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderEnabled(b, ca, false);
const states = [getCollider(a, ca).enabled, getCollider(b, cb).enabled];
assert.deepEqual(states, [undefined, false]);
console.log(String(states[0]), states[1]);
```
**Out[5]=**
```text
undefined false
```

## See Also

See [`removeCollider`](removeCollider.md) to remove it, [`setBodyEnabled`](setBodyEnabled.md) for a complete body, [`setSensor`](setSensor.md) for overlap events only, and [`setCollisionGroups`](setCollisionGroups.md) for selective contacts.

[`removeCollider`](removeCollider.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`setSensor`](setSensor.md) · [`setCollisionGroups`](setCollisionGroups.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L995`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L995)

<!-- END GENERATED -->
