[PhysJS Reference](../../index.md) / [World](index.md) / removeColliders

# removeColliders

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:870`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L870)

**Usage**

```ts
removeColliders(world, handles, options?)
```

`removeColliders(world, handles, options?)` detaches every named collider in one atomic pass: it validates all handles, by default re-aggregates the mass of each affected body against the remainder, and only then deletes the records and retires the stale contact caches.

## Import

```ts
import { removeColliders } from '@danielsimonjr/physjs';
```

## Details

- `handles` is an array of `ColliderHandle`s; duplicates collapse into one removal, an empty array does nothing, and handles may belong to different bodies - each affected body is checked and then updated within the single call.
- Validation runs for the whole batch before anything changes. A handle that names no live collider in `world`, such as an already-removed handle, throws `RangeError: collider handle <N> is not a live collider in this world`. A collider packed by a voxel grid throws `RangeError: edit the parent voxel grid instead of its packed collider`, a chain segment throws `RangeError: remove the parent chain instead of its segment`, and a collider of a live heightfield throws `RangeError: remove the parent heightfield instead of its collider`. Remove these parts through their owners.
- A collider handle is a counter that starts at 1 in every world, and it carries no world identity. A handle from another world is not detected when `world` holds a live collider with the same number: the call then deletes that unrelated collider.
- By default, for each dynamic body that loses a mass-bearing part (`contributesMass` not `false`), the remaining parts plus any additional mass are re-summed. The result depends on the `massFrame` of the body.
- `options.updateMass` is `true` by default. With `{ updateMass: false }`, the call removes the parts and does no mass work: the mass, the inertia and the automatic mass frame of each body stay, and there is no check of the remainder. The next collider edit that computes the mass of the body, or a call of `applyMassFromShapes`, uses all the mass-bearing colliders and does the check then. An unknown option field throws a `TypeError`, and so does an `updateMass` value that is not a boolean.
- With the default `massFrame: 'principal'`, the remainder must keep the centre of mass on the body origin (relative tolerance 1e-12). Otherwise the call throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false`. In a 3-D world the body axes must also stay principal inertia axes. Otherwise the call throws `RangeError: compound axes must be principal inertia axes; use contributesMass: false for explicit inertia`.
- With `massFrame: 'automatic'`, an off-centre remainder is not rejected. The call fits a new centre of mass and new principal axes, so `getPosition` and `getRotation` can change, while the authored origin (`getBodyOriginPose`) and the world poses of the remaining colliders stay the same.
- By default, removal of the last mass-bearing part of a dynamic body restores the default mass and inertia (`Infinity`) only when the body has no additional mass. A positive scalar from `setAdditionalMass` stays as the mass, with infinite inertia. A full additional-mass object supplies both the mass and the inertia.
- Removing a `contributesMass: false` part runs no aggregation, so explicit `addBody` mass and inertia survive a removal of only massless parts. Static and `kinematic-velocity` bodies skip the mass step, and so do `kinematic-position` bodies with the default mass frame. A `kinematic-position` body with `massFrame: 'automatic'` is recentred on the remainder, but its mass still reads `Infinity`.
- The commit clears the cached contact impulses and manifolds of every pair that involves a removed collider. For each removed collider that is enabled and is not a sensor, it wakes the owning body and the body of every non-sensor collider that touched it at the last step, so a sleeping body that rests on a removed support is awake as soon as the call returns.
- Removal of a sensor or a disabled collider does not wake the owning body or the touching bodies. One exception exists: a removal that refits an automatic mass frame always wakes the refitted body.
- Removed handles are retired: `world.colliders.next` only increases as colliders are added, so `addColliders` mints fresh values and does not re-issue a removed handle. `restore` puts back the counter of the snapshot together with the colliders, so handles minted after the snapshot can be issued again.
- `removeCollider(world, handle)` is exactly this call with a one-element array; `removeBody` detaches a body's parts through its own internal path; to change geometry while keeping the handle, use `setColliderShapes` instead of remove-then-add.

### TypeScript signatures

```ts
function removeColliders(world: World, handles: readonly ColliderHandle[], options?: MassUpdateOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, applyMassFromShapes, createWorld, getBodyOriginPose, getCollider, getLinearVelocity, getMass, getPosition, isSleeping, removeColliders, setAdditionalMass, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove a two-part compound at once: the aggregate is recomputed, the body returns to infinite mass because nothing mass-bearing and no additional mass remains, and the records disappear.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const parts = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [-1, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [1, 0] },
]);
assert.ok(Math.abs(getMass(world, body) - 8) < 1e-6);
console.log(String(getMass(world, body)));
removeColliders(world, parts);
assert.equal(getMass(world, body), Infinity);
assert.equal(getCollider(world, parts[0]), undefined);
console.log(String(getMass(world, body)));
console.log(String(getCollider(world, parts[0])));
```
**Out[1]=**
```text
8
Infinity
undefined
```

A partial removal re-aggregates the body mass over the surviving parts; the kept record keeps its own mass.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 2 },
]);
assert.ok(Math.abs(getMass(world, body) - 12) < 1e-6);
console.log(String(getMass(world, body)));
removeColliders(world, [a]);
assert.ok(Math.abs(getMass(world, body) - 8) < 1e-6);
assert.ok(Math.abs(getCollider(world, b).mass - 8) < 1e-6);
console.log(String(getMass(world, body)));
console.log(String(getCollider(world, b).mass));
```
**Out[2]=**
```text
12
8
8
```

### Scope

An empty array is a no-op and duplicate handles collapse into one removal; the removal re-aggregates the remainder.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 2 },
]);
removeColliders(world, []);
assert.ok(Math.abs(getMass(world, body) - 12) < 1e-6);
console.log(String(getMass(world, body)));
removeColliders(world, [a, a]);
assert.ok(Math.abs(getMass(world, body) - 8) < 1e-6);
console.log(String(getMass(world, body)));
```
**Out[3]=**
```text
12
8
```

One call can span bodies: a massless part on a dynamic body and a solid part on a static body both go, and the dynamic body's explicit mass is untouched.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic', mass: 3, inertia: [1] });
const right = addBody(world, { type: 'static' });
const ha = addCollider(world, left, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, contributesMass: false });
const hb = addCollider(world, right, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
removeColliders(world, [ha, hb]);
assert.equal(getMass(world, left), 3);
assert.equal(getCollider(world, ha), undefined);
assert.equal(getCollider(world, hb), undefined);
console.log([String(getMass(world, left)), String(getCollider(world, ha) ?? 'gone'), String(getCollider(world, hb) ?? 'gone')].join(' '));
```
**Out[4]=**
```text
3 gone gone
```

A body with `massFrame: 'automatic'` is recentred, not rejected. Parts of 1 kg at x = -2 and 3 kg at x = 2 put the centre of mass at x = 1. Removal of the 3 kg part moves the centre to x = -2, and the authored origin stays at 0.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const circle = { type: 'circle', radius: 0.5 };
const [light, heavy] = addColliders(world, body, [
  { shape: circle, density: 1, massOverride: 1, offset: [-2, 0] },
  { shape: circle, density: 1, massOverride: 3, offset: [2, 0] },
]);
const round = (v) => Math.round(v * 1e9) / 1e9;
const read = () => ({ mass: round(getMass(world, body)), centre: getPosition(world, body).map(round) });
const before = read();
removeColliders(world, [heavy]);
const after = read();
const origin = getBodyOriginPose(world, body).position.map(round);
assert.ok(Math.abs(before.mass - 4) < 1e-6);
assert.ok(Math.abs(before.centre[0] - 1) < 1e-6);
assert.ok(Math.abs(after.mass - 1) < 1e-6);
assert.ok(Math.abs(after.centre[0] - -2) < 1e-6);
assert.ok(origin.every((x) => Math.abs(x) < 1e-6));
console.log(JSON.stringify(before));
console.log(JSON.stringify(after));
console.log(JSON.stringify(origin));
```
**Out[5]=**
```text
{"mass":4,"centre":[1,0]}
{"mass":1,"centre":[-2,0]}
[0,0]
```

### Properties and Relations

`removeCollider` is the one-part form; a removed handle value is not re-issued because adding colliders only advances the world's collider counter.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const a = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeColliders(world, [a]);
const c = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
assert.deepEqual([a, b, c], [1, 2, 3]);
console.log(JSON.stringify([a, b, c]));
```
**Out[6]=**
```text
[1,2,3]
```

Removing the support wakes the sleeper resting on it: the touching-pair dependents are woken during the commit, so the ball reads awake immediately after the call and the next step shows it falling.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0, 2, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
for (let i = 0; i < 180; i++) step(world, 1 / 60);
assert.equal(isSleeping(world, ball), true);
console.log(String(isSleeping(world, ball)));
removeColliders(world, [ground]);
assert.equal(isSleeping(world, ball), false);
step(world, 1 / 60);
assert.ok(getLinearVelocity(world, ball)[1] < 0);
console.log([String(isSleeping(world, ball)), String(getLinearVelocity(world, ball)[1] < 0)].join(' '));
```
**Out[7]=**
```text
true
false true
```

Additional mass survives the removal of every collider: a 2 kg part plus a scalar load of 2.25 kg reads 4.25 kg, and the body keeps 2.25 kg after the part is gone.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const part = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
setAdditionalMass(world, body, 2.25);
const before = getMass(world, body);
removeColliders(world, [part]);
const after = getMass(world, body);
assert.ok(Math.abs(before - 4.25) < 1e-6);
assert.ok(Math.abs(after - 2.25) < 1e-6);
console.log(String(before));
console.log(String(after));
```
**Out[8]=**
```text
4.25
2.25
```

`updateMass: false` delays the mass step and its check. The removal of one of two 4 kg parts keeps the mass at 8 kg. `applyMassFromShapes` then rejects the remainder, and the mass stays 8 kg.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [1, 1] };
const [a, b] = addColliders(world, body, [-2, 2].map((x) => ({ shape, density: 1, offset: [x, 0] })));
removeColliders(world, [a], { updateMass: false });
const deferred = getMass(world, body);
let threw = false;
try {
  applyMassFromShapes(world, body);
} catch (error) {
  threw = error instanceof RangeError;
}
assert.equal(getCollider(world, b).mass, 4);
assert.equal(getCollider(world, a), undefined);
assert.equal(deferred, 8);
assert.equal(threw, true);
assert.equal(getMass(world, body), 8);
console.log(deferred, threw);
```
**Out[9]=**
```text
8 true
```

### Possible Issues

With the default mass frame, a remainder that unbalances the body is rejected before any mutation - the mass and the records are unchanged, and the balanced full removal then succeeds.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [-2, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [2, 0] },
]);
assert.ok(Math.abs(getMass(world, body) - 8) < 1e-6);
console.log(String(getMass(world, body)));
try {
  removeColliders(world, [a]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
assert.ok(Math.abs(getMass(world, body) - 8) < 1e-6);
assert.notEqual(getCollider(world, a), undefined);
console.log(String(getMass(world, body)) + ' ' + String(getCollider(world, a) !== undefined));
removeColliders(world, [a, b]);
assert.equal(getMass(world, body), Infinity);
console.log(String(getMass(world, body)));
```
**Out[10]=**
```text
8
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
8 true
Infinity
```

In a 3-D world a balanced remainder can still fail on its axes. Four 1 kg spheres at the corners of a square have principal axes along x, y and z. Removal of one diagonal pair keeps the centre but tilts the principal axes, so the call throws a different message and the mass stays at 4 kg.

**In[11]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const corners = [[1, 1, 0], [-1, -1, 0], [1, -1, 0], [-1, 1, 0]];
const parts = addColliders(world, body, corners.map((offset) => ({
  shape: { type: 'sphere', radius: 0.5 },
  density: 1,
  massOverride: 1,
  offset,
})));
try {
  removeColliders(world, [parts[2], parts[3]]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
assert.ok(Math.abs(getMass(world, body) - 4) < 1e-6);
assert.notEqual(getCollider(world, parts[2]), undefined);
console.log(String(getMass(world, body)) + ' ' + String(getCollider(world, parts[2]) !== undefined));
```
**Out[11]=**
```text
RangeError: compound axes must be principal inertia axes; use contributesMass: false for explicit inertia
4 true
```

Removal is not idempotent: a second call with the same handle, and a call with a never-minted value, both reject as not live.

**In[12]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const h = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeColliders(world, [h]);
const errors = [];
for (const attempt of [h, 5]) {
  try {
    removeColliders(world, [attempt]);
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
  }
}
assert.deepEqual(errors, [
  'RangeError: collider handle 1 is not a live collider in this world',
  'RangeError: collider handle 5 is not a live collider in this world',
]);
console.log(errors.join('\n'));
```
**Out[12]=**
```text
RangeError: collider handle 1 is not a live collider in this world
RangeError: collider handle 5 is not a live collider in this world
```

Removal of a sensor does not wake its sleeping body. Removal of an enabled solid part does.

**In[13]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const circle = { type: 'circle', radius: 0.5 };
const sensor = addCollider(world, body, { shape: circle, density: 1, contributesMass: false, sensor: true });
const solid = addCollider(world, body, { shape: circle, density: 1, contributesMass: false });
sleepBody(world, body);
removeColliders(world, [sensor]);
const afterSensor = isSleeping(world, body);
removeColliders(world, [solid]);
const afterSolid = isSleeping(world, body);
assert.deepEqual([afterSensor, afterSolid], [true, false]);
console.log(String(afterSensor));
console.log(String(afterSolid));
```
**Out[13]=**
```text
true
false
```

A handle from another world is not always rejected. The first collider of every new world has the handle 1, so a call with the wrong world deletes the unrelated collider there and leaves the intended collider in place.

**In[14]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const circle = { shape: { type: 'circle', radius: 1 }, density: 1 };
const intended = addCollider(a, addBody(a, { type: 'static' }), circle);
const unrelated = addCollider(b, addBody(b, { type: 'static' }), circle);
assert.equal(intended, 1);
assert.equal(unrelated, 1);
removeColliders(b, [intended]);
const left = [getCollider(b, unrelated) !== undefined, getCollider(a, intended) !== undefined];
assert.deepEqual(left, [false, true]);
console.log(left.map(String).join(' '));
```
**Out[14]=**
```text
false true
```

## See Also

See [`removeCollider`](removeCollider.md) for the one-part form, [`addColliders`](addColliders.md) for the matching atomic attach, [`getCollider`](getCollider.md) for reading a record back, [`getMass`](getMass.md) for the aggregated body mass, and [`setAdditionalMass`](setAdditionalMass.md) for the load that survives a removal.

[`removeCollider`](removeCollider.md) · [`addColliders`](addColliders.md) · [`getCollider`](getCollider.md) · [`getMass`](getMass.md) · [`setAdditionalMass`](setAdditionalMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L870`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L870)

<!-- END GENERATED -->
