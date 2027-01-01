[PhysJS Reference](../../index.md) / [World](index.md) / removeCollider

# removeCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:871`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L871)

**Usage**

```ts
removeCollider(world, handle, options?)
```

`removeCollider(world, handle, options?)` detaches one collider from its body. The handle is then no longer live.

## Import

```ts
import { removeCollider } from '@danielsimonjr/physjs';
```

## Details

- It is equal to `removeColliders(world, [handle], options)`.
- By default, when you remove a mass-bearing collider, a dynamic body gets new mass and inertia from the remaining mass-bearing colliders and the additional mass. When both are absent, the mass becomes `Infinity`. The removal of a collider with `contributesMass: false` does not change the mass.
- This calculation includes a check. For a dynamic body without `massFrame: "automatic"`, the mass-bearing colliders must keep their common centre of mass at the body origin. In 3-D their common axes must also be principal axes. If not, the function throws a `RangeError` and the world does not change.
- `options.updateMass` is `true` by default. With `{ updateMass: false }`, the call removes the collider and does no mass work: the mass, the inertia and the automatic mass frame of the body stay, and there is no check of the remainder. The next collider edit that computes the mass of the body, or a call of `applyMassFromShapes`, uses all the mass-bearing colliders and does the check then. An unknown option field throws a `TypeError`, and so does an `updateMass` value that is not a boolean.
- The body and the bodies in contact with the collider wake. The removal of a sensor or a disabled collider wakes no body, except when it carries mass on a body with `massFrame: "automatic"` and the call updates the mass. That body then wakes.
- A pair that had a begin event gets its `contactEnd` or `sensorEnd` event from the next `step`.
- A segment of an attached chain throws a `RangeError`. Remove the chain instead.
- A collider of a live heightfield from `addHeightfield` throws `RangeError: remove the parent heightfield instead of its collider`. Use `removeHeightfield`, or make a hole with `setHeightfieldHoles`.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A removed handle is not used again, because the counter only increases. `restore` sets the counter back to the saved value.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function removeCollider(world: World, handle: ColliderHandle, options?: MassUpdateOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, addHeightfield, applyForce, createWorld, drainEvents, getCollider, getHeightfieldColliders, getLinearVelocity, getMass, removeCollider, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove the only collider. The handle is no longer live.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeCollider(world, h);
const record = getCollider(world, h);
assert.equal(record, undefined);
console.log(record === undefined);
```
**Out[1]=**
```text
true
```

### Scope

The mass changes from 3 kg to 1 kg when one of 2 centred parts is removed.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const [, second] = addColliders(world, body, [{ shape, density: 1 }, { shape, density: 2 }]);
const before = getMass(world, body);
removeCollider(world, second);
const after = getMass(world, body);
assert.deepEqual([before, after], [3, 1]);
console.log([before, after]);
```
**Out[2]=**
```text
[3,1]
```

### Properties and Relations

A contact ends at the next step: the queue has 1 `contactEnd` event.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
step(world, 0.001);
drainEvents(world);
removeCollider(world, b);
step(world, 0.001);
const ends = drainEvents(world).filter((e) => e.type === 'contactEnd');
assert.equal(ends.length, 1);
assert.deepEqual([ends[0].colliderA, ends[0].colliderB], [a, b]);
console.log(ends.length);
```
**Out[3]=**
```text
1
```

With `updateMass: false`, a removal that leaves the body out of balance does not throw, and the mass stays 2 kg. The next removal updates the mass, and it becomes `Infinity`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const [left, right] = addColliders(world, body, [-1, 1].map((x) => ({ shape, density: 1, offset: [x, 0] })));
removeCollider(world, left, { updateMass: false });
const deferred = getMass(world, body);
removeCollider(world, right);
const updated = getMass(world, body);
assert.equal(deferred, 2);
assert.equal(updated, Infinity);
console.log(deferred, String(updated));
```
**Out[4]=**
```text
2 Infinity
```

### Possible Issues

After the removal of the last mass-bearing collider, the mass is `Infinity`, so a force of 1000 N gives 0 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeCollider(world, h);
const mass = getMass(world, body);
applyForce(world, body, [1000, 0]);
step(world, 1);
const speed = getLinearVelocity(world, body)[0];
assert.equal(mass, Infinity);
assert.equal(speed, 0);
console.log(String(mass), speed);
```
**Out[5]=**
```text
Infinity 0
```

A live heightfield owns its colliders, so the removal of one of them throws.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const terrain = addHeightfield(world, addBody(world, { type: 'static' }), [[0, 0], [0, 0]]);
const [face] = getHeightfieldColliders(world, terrain);
let message = '';
try {
  removeCollider(world, face);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: remove the parent heightfield instead of its collider');
console.log(message);
```
**Out[6]=**
```text
RangeError: remove the parent heightfield instead of its collider
```

A collider handle carries no world identity. A handle from world `a` removes the unrelated collider of world `b`. The counts are 1 and 0.

**In[7]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
assert.equal(ca, cb);
removeCollider(b, ca);
const counts = [a.colliders.byHandle.size, b.colliders.byHandle.size];
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[7]=**
```text
[1,0]
```

## See Also

See [`removeColliders`](removeColliders.md) to remove a balanced set, [`addCollider`](addCollider.md), [`setColliderEnabled`](setColliderEnabled.md) to pause a collider, and [`removeBody`](removeBody.md).

[`removeColliders`](removeColliders.md) · [`addCollider`](addCollider.md) · [`setColliderEnabled`](setColliderEnabled.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L871`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L871)

<!-- END GENERATED -->
