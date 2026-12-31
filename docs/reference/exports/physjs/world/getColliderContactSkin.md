[PhysJS Reference](../../index.md) / [World](index.md) / getColliderContactSkin

# getColliderContactSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:836`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L836)

**Usage**

```ts
getColliderContactSkin(world, handle)
```

`getColliderContactSkin(world, handle)` returns the collider's stored contact skin in metres, the outward stand-off that pads force-producing contacts, or 0 when the collider has none.

## Import

```ts
import { getColliderContactSkin } from '@danielsimonjr/physjs';
```

## Details

- The skin is a physical stand-off in metres: a finite non-negative number read with `?? 0`, so a collider authored without a `contactSkin` (or reset by `setColliderContactSkin(world, handle, 0)`) reads 0 and its record stores no field at all.
- The effective gap for force-producing contacts is the SUM of both colliders' skins: a pair with geometric separation less than the sum produces contacts whose depth is the signed remainder, and either collider's skin alone widens the pair. Sensor pairs ignore both skins entirely: a sensor contact exists only when the bare surfaces overlap, so a skin-only gap produces neither contact geometry nor a `sensorBegin` event.
- The read uses only the live-record lookup, so it works on every collider kind: sensors (which retain their setting for later use), packed colliders inside a voxel grid, and chain segments that carry the per-segment skin of their scenario asset.
- Reading does not wake sleepers, does not invalidate contact caches and leaves the world checksum unchanged; waking and cache retirement belong to `setColliderContactSkin`.
- Geometric queries (`raycast`, `shapeCast`, `overlap`, `projectPoint`, `colliderAabb`) use the bare surface and ignore the skin entirely; only contact resolution and the opt-in per-query margin see it.
- A handle that was never minted, was removed with `removeCollider`, or belongs to a different world throws `RangeError: collider handle <n> is not live in this world`.
- The same number is visible on the stored record as `getCollider(world, handle).contactSkin`; the getter is the defined read because it supplies the 0 default instead of `undefined`.

### TypeScript signatures

```ts
function getColliderContactSkin(world: World, handle: ColliderHandle): number
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, colliderAabb, createWorld, drainEvents, findContacts, getCollider, getColliderContactSkin, getLinearVelocity, raycast, removeCollider, setColliderContactSkin, setColliderShape, setPosition, setSensor, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the skin authored in a collider descriptor and the 0 default of a bare collider on the same body.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const slab = addCollider(world, ground, { shape: { type: 'rectangle', halfExtents: [1, 0.25] }, density: 1, contactSkin: 0.1 });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.25 }, density: 1, offset: [5, 0] });
console.log(getColliderContactSkin(world, slab));
console.log(getColliderContactSkin(world, probe));
```
**Out[1]=**
```text
0.1
0
```

The getter round-trips `setColliderContactSkin`, including the reset to 0, which deletes the stored field.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.4] });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
console.log(getColliderContactSkin(world, handle));
setColliderContactSkin(world, handle, 0.25);
console.log(getColliderContactSkin(world, handle));
setColliderContactSkin(world, handle, 0);
console.log(getColliderContactSkin(world, handle));
```
**Out[2]=**
```text
0
0.25
0
```

### Scope

A sensor retains its stored skin even though sensor pairs ignore both skins for contacts.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
setSensor(world, handle, true);
console.log(getColliderContactSkin(world, handle));
```
**Out[3]=**
```text
0.05
```

Reshaping a collider with `setColliderShape` preserves its skin.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.06 });
setColliderShape(world, handle, { type: 'circle', radius: 0.3 });
console.log(getColliderContactSkin(world, handle));
```
**Out[4]=**
```text
0.06
```

The accessor is dimension-agnostic: a 3-D box collider reads exactly the same way.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static' });
const handle = addCollider(world, ground, { shape: { type: 'box', halfExtents: [4, 0.25, 4] }, density: 1, offset: [0, -0.25, 0], contactSkin: 0.1 });
console.log(getColliderContactSkin(world, handle));
```
**Out[5]=**
```text
0.1
```

### Properties and Relations

The stored record carries the same value; a zero skin is simply absent from the record, and the getter supplies the 0 default.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
console.log([getColliderContactSkin(world, handle), getCollider(world, handle).contactSkin ?? 'absent'].join(' '));
setColliderContactSkin(world, handle, 0.15);
console.log([getColliderContactSkin(world, handle), getCollider(world, handle).contactSkin].join(' '));
```
**Out[6]=**
```text
0 absent
0.15 0.15
```

Force contacts see the SUM of both skins: a ball 0.10 above a plane keeps a contact while the combined skin is 0.15, and loses it when the plane's skin drops to 0.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1, contactSkin: 0.1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.35] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
console.log(findContacts(world).length);
setColliderContactSkin(world, 1, 0);
console.log(findContacts(world).length);
```
**Out[7]=**
```text
1
0
```

Geometric queries ignore the skin: the AABB and a ray against a skinned slab still refer to the bare surface.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const handle = addCollider(world, ground, { shape: { type: 'rectangle', halfExtents: [4, 0.25] }, density: 1, offset: [0, -0.25], contactSkin: 0.1 });
console.log(colliderAabb(world, getCollider(world, handle)).max[1]);
console.log(raycast(world, [0, 2], [0, -4]).distance);
```
**Out[8]=**
```text
0
2
```

### Possible Issues

Reading a removed handle throws; the live-record lookup is the only validation the getter performs.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
removeCollider(world, handle);
try {
  getColliderContactSkin(world, handle);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: collider handle 1 is not live in this world
```

A retained sensor skin does not pad the pair: a skin-only gap yields no contact or event, and a step only emits `sensorBegin` after the bodies geometrically overlap.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1, contactSkin: 0.1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.35] });
const sphere = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, contactSkin: 0.05 });
setSensor(world, sphere, true);
console.log(findContacts(world).length);
setPosition(world, body, [0, 0.2]);
step(world, 0.01);
console.log(drainEvents(world).map((e) => e.type).join(','));
console.log(getLinearVelocity(world, body)[1]);
```
**Out[10]=**
```text
0
sensorBegin
0
```

## See Also

See [`setColliderContactSkin`](setColliderContactSkin.md) for the validating write, [`addCollider`](addCollider.md) for the descriptor field, [`getCollider`](getCollider.md) for the raw record, [`setSensor`](setSensor.md) for the sensor toggle that makes pairs ignore the skins, and [`findContacts`](findContacts.md) for the skinned contact geometry.

[`setColliderContactSkin`](setColliderContactSkin.md) · [`addCollider`](addCollider.md) · [`getCollider`](getCollider.md) · [`setSensor`](setSensor.md) · [`findContacts`](../collision/findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L836`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L836)

<!-- END GENERATED -->
