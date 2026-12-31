[PhysJS Reference](../../index.md) / [World](index.md) / setColliderContactSkin

# setColliderContactSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:842`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L842)

**Usage**

```ts
setColliderContactSkin(world, handle, distance)
```

`setColliderContactSkin(world, handle, distance)` sets the collider's contact skin, the physical stand-off in metres that pads its force-producing contacts, without changing the shape, pose or mass, and wakes every body whose contact support the change creates or removes.

## Import

```ts
import { setColliderContactSkin } from '@danielsimonjr/physjs';
```

## Details

- The unit is the metre. `distance` is stored on the collider record as `contactSkin`; only a finite non-negative number is accepted. Writing 0 deletes the field, so a collider reset to 0 serializes exactly like a collider that never carried a skin (`snapshot` after `setColliderContactSkin(world, h, 0)` is byte-equal to the snapshot taken before any skin was set).
- Validation matches the `contactSkin` descriptor field and runs before anything is written. A non-number throws `TypeError: contactSkin must be a number; got null`. A negative or non-finite distance throws `RangeError: contactSkin must be a finite number >= 0; got ...` (this covers NaN and Infinity). A finite distance so large that a pair sum of two skins would overflow throws `RangeError: contactSkin pair sum would overflow` (the check is `Number.isFinite(2 * skin)`, so `Number.MAX_VALUE` is rejected). Nothing is written when a check fails: mass, snapshot and checksum are untouched.
- The pair skin for force-producing contacts is the SUM of both colliders' skins; a sensor pair uses 0. `findContacts` forms the pair when the bare-surface separation is at most the pair skin plus a small roundoff allowance (`8 * Number.EPSILON * max(1, skin)`), and reports each point depth as the bare geometric depth plus the pair skin, i.e. the signed remainder `sumOfSkins - geometricGap`: 0 at exact touching, positive inside the pad or genuinely overlapped, negative separated (clamped at the query margin for multi-point patches).
- Writing the current value returns at once: no wake, no cache invalidation, no checksum change. Comparing `checksum(world)` before and after the call is the cheap test for the no-op.
- The edit applies before any `step`: `findContacts` queried after the call already reflects the new skin. Writing a different value discards this collider's cached contact impulses, its broadphase proxies (the contact-side AABB, rebuilt from `skin + roundoff` padding, not `colliderAabb`, which keeps bare geometric bounds) and the cached contact manifolds it participates in. Mass and geometric bounds are untouched: `getMass` and `colliderAabb` are unchanged by a skin edit.
- The call wakes the edited collider's own body and every non-sensor partner of its touching pairs, whether the skin grows or shrinks. In addition, any sleeping dynamic body whose bare separation from the edited collider is within the new pair skin plus the roundoff allowance (checked by a proximity query on the skin-padded bounds) is woken at once, so a widened stand-off takes hold without a step. When a shrinking skin removes the contact that supported a sleeper, that sleeper is woken too, since it no longer has support.
- The edit replays deterministically: restoring a snapshot and applying the same sequence of skin writes reproduces the same checksum and event stream, so the write is safe inside recorded scripts.
- The handle is checked first. A removed handle, or any handle not minted by this world, throws `RangeError: collider handle <n> is not live in this world`. A collider packed inside a voxel grid throws `RangeError: edit the parent voxel grid instead of its packed collider`.
- Related: `getColliderContactSkin` (the validating read with the 0 default), `addCollider` (the same number authored as a descriptor field), `setColliderShape` (replaces the shape but preserves the skin), `setSensor` (makes the pair ignore both skins), `findContacts` (the skinned contact geometry).

### TypeScript signatures

```ts
function setColliderContactSkin(world: World, handle: ColliderHandle, distance: number): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, colliderAabb, createWorld, findContacts, getCollider, getColliderContactSkin, getMass, isSleeping, removeCollider, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set a skin on a half-space while a ball sits 0.10 m above it: the pair keeps a contact whose depth is the signed remainder of skin sum minus bare gap.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const slab = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.35] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
console.log(findContacts(world).length);
setColliderContactSkin(world, slab, 0.1);
const manifold = findContacts(world)[0];
console.log([findContacts(world).length, +manifold.points[0].depth.toFixed(6)].join(' '));
```
**Out[1]=**
```text
0
1 0.05
```

The write changes contacts, not geometry or mass: the geometric AABB and the body's mass survive a skin edit.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.4] });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const before = colliderAabb(world, getCollider(world, ball));
const mass = getMass(world, body);
setColliderContactSkin(world, ball, 0.05);
const after = colliderAabb(world, getCollider(world, ball));
console.log([getColliderContactSkin(world, ball), before.max[1] === after.max[1], getMass(world, body) === mass].join(' '));
```
**Out[2]=**
```text
0.05 true true
```

### Scope

Writing the current value is a true no-op (the checksum is unchanged); writing a new value takes effect before any step.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const slab = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1, contactSkin: 0.1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.35] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
const saved = checksum(world);
setColliderContactSkin(world, slab, 0.1);
console.log(checksum(world) === saved);
setColliderContactSkin(world, slab, 0.2);
const manifold = findContacts(world)[0];
console.log([findContacts(world).length, +manifold.points[0].depth.toFixed(6)].join(' '));
```
**Out[3]=**
```text
true
1 0.15
```

Enlarging the pair skin wakes a sleeping body that the wider stand-off newly supports, and the contact exists at once.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const slab = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.38] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
sleepBody(world, body);
setColliderContactSkin(world, slab, 0.1);
console.log(isSleeping(world, body));
console.log(+findContacts(world)[0].points[0].depth.toFixed(6));
```
**Out[4]=**
```text
false
0.02
```

### Properties and Relations

Either partner's skin widens the pair: the depth tracks skin sum minus bare gap 0.08 as each side is edited, and the contact vanishes when the sum drops below the gap.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const slab = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.33] });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const probe = () => {
  const manifold = findContacts(world)[0];
  return manifold ? +manifold.points[0].depth.toFixed(6) : 'none';
};
console.log(probe());
setColliderContactSkin(world, slab, 0.1);
console.log(probe());
setColliderContactSkin(world, ball, 0.05);
console.log(probe());
setColliderContactSkin(world, slab, 0);
console.log(probe());
```
**Out[5]=**
```text
none
0.02
0.07
none
```

Support is symmetrical: zeroing the skin lifts the stand-off and wakes the sleeping body it supported; restoring the skin rebuilds the contact.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const slab = addCollider(world, addBody(world, { type: 'static', position: [0, -0.25] }), { shape: { type: 'rectangle', halfExtents: [1, 0.25] }, density: 1, contactSkin: 0.1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.4] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
step(world, 0.01);
sleepBody(world, body);
setColliderContactSkin(world, slab, 0);
console.log([isSleeping(world, body), findContacts(world).length].join(' '));
setColliderContactSkin(world, slab, 0.1);
console.log([isSleeping(world, body), findContacts(world).length].join(' '));
```
**Out[6]=**
```text
false 0
false 1
```

### Possible Issues

Every invalid distance throws before anything is written, and a finite but pair-overflow skin is rejected too.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const attempt = (distance) => {
  try {
    setColliderContactSkin(world, handle, distance);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(-0.1);
attempt(NaN);
attempt(Infinity);
attempt(Number.MAX_VALUE);
attempt(null);
console.log(getColliderContactSkin(world, handle));
```
**Out[7]=**
```text
RangeError: contactSkin must be a finite number >= 0; got -0.1
RangeError: contactSkin must be a finite number >= 0; got NaN
RangeError: contactSkin must be a finite number >= 0; got Infinity
RangeError: contactSkin pair sum would overflow
TypeError: contactSkin must be a number; got null
0
```

A removed collider has a stale handle: the setter validates the live record before the distance.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
removeCollider(world, handle);
try {
  setColliderContactSkin(world, handle, 0.1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: collider handle 1 is not live in this world
```

## See Also

See [`getColliderContactSkin`](getColliderContactSkin.md) for the validating read with the 0 default, [`addCollider`](addCollider.md) for the same number authored as a descriptor field, [`findContacts`](findContacts.md) for the skinned contact geometry and depth sign, [`setSensor`](setSensor.md) for the toggle that makes a pair ignore both skins, and [`getCollider`](getCollider.md) for the raw record behind both accessors.

[`getColliderContactSkin`](getColliderContactSkin.md) · [`addCollider`](addCollider.md) · [`findContacts`](../collision/findContacts.md) · [`setSensor`](setSensor.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L842`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L842)

<!-- END GENERATED -->
