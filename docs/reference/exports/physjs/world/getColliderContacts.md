[PhysJS Reference](../../index.md) / [World](index.md) / getColliderContacts

# getColliderContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L131)

**Usage**

```ts
getColliderContacts(world, collider)
```

`getColliderContacts(world, collider)` lists the non-sensor contact pairs of one live collider accepted by the last detection pass, each with its solver pair key and warm-start impulses.

## Import

```ts
import { getColliderContacts } from '@danielsimonjr/physjs';
```

## Details

- The listing reads `world.solver.touching`, the pair map written by the last detection pass, and reports each pair whose `colliderA` or `colliderB` equals the argument. No detection re-runs: a teleport with `setPosition` changes nothing until the next `step`, so results can be stale between steps.
- Each element is `{ colliderA, colliderB, bodyA, bodyB, key, impulses }`. `colliderA` holds the lower collider handle and `colliderB` the higher one; `bodyA` and `bodyB` are the owning bodies. `key` is the solver pair key `"<colliderA>:<colliderB>"`, reused if the same colliders meet again.
- Sensor pairs are never listed: pairs whose key starts with `sensor:` and pairs with either collider flagged as a sensor are skipped. Read the visitors of a sensor with `getSensorOverlaps` instead. Converting a collider between sensor and solid does not move its old pair in or out of this listing; only the next `step` re-classifies it.
- Every read retests liveness: a pair whose collider was removed (`removeCollider`) or disabled (`setColliderEnabled`) drops from the listing at once, while the underlying pair map is only rewritten at the next `step`.
- `impulses` is a structured clone of the solver's warm-start cache entry for the pair key, one `CachedImpulse` per contact point (one point between two circles). `normal` and `tangent` carry the accumulated normal and tangential impulses in N·s, and `position` is the contact point in world-frame metres. A pair whose response was suppressed with `preSolve: () => false` is still listed but has an empty impulse list.
- The listing is a fresh clone on every read: mutating a returned pair or its impulses leaves the world state untouched (the test suite proves this with `checksum`). The listing is empty before the first `step`.
- The handle is validated with a liveness lookup, not a body slot check: an unknown or removed collider handle raises `RangeError: unknown collider <handle>`. Pass a collider handle, not a body; `getBodyContacts` is the body-level call and accepts any stale-prone body slot.

### TypeScript signatures

```ts
function getColliderContacts(world: World, collider: ColliderHandle): ActiveContact[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getBodyContacts, getColliderContacts, getSensorOverlaps, removeCollider, setColliderEnabled, setSensor, step } from '@danielsimonjr/physjs';
```

### Basic Examples

List one collider's pair after a step and read its fields; the static side reports the same pair.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const wall = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(getColliderContacts(world, part).length);
step(world, 0.01);
const contacts = getColliderContacts(world, part);
console.log(contacts.length);
console.log(contacts[0].key);
console.log(contacts[0].colliderA, contacts[0].colliderB);
console.log(contacts[0].bodyA, contacts[0].bodyB);
console.log(getColliderContacts(world, wall).length);
```
**Out[1]=**
```text
0
1
1:2
1 2
0 1
1
```

Read the warm-start impulses of a pair solved with an approach velocity.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0], linearVelocity: [-1, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const [contact] = getColliderContacts(world, part);
console.log(contact.impulses.length);
console.log(contact.impulses[0].normal > 0);
```
**Out[2]=**
```text
1
true
```

### Scope

A sensor collider keeps its pair out of this listing; after setSensor to solid, the same overlapping collider is listed again.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(getSensorOverlaps(world, probe).length);
console.log(getColliderContacts(world, probe).length);
console.log(getColliderContacts(world, part).length);
setSensor(world, probe, false);
step(world, 0.01);
console.log(getColliderContacts(world, probe).length);
```
**Out[3]=**
```text
1
0
0
1
```

Disabling one collider of a pair drops the pair from both sides' listings at once, without a step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const wall = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(getColliderContacts(world, part).length);
setColliderEnabled(world, wall, false);
console.log(getColliderContacts(world, wall).length);
console.log(getColliderContacts(world, part).length);
setColliderEnabled(world, wall, true);
step(world, 0.01);
console.log(getColliderContacts(world, part).length);
```
**Out[4]=**
```text
1
0
0
1
```

### Properties and Relations

A body with two colliders holds one accepted pair; the distant collider queries empty and the near one holds the pair that getBodyContacts also lists.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const pillar = addBody(world, { type: 'static' });
addCollider(world, pillar, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const body = addBody(world, { type: 'dynamic', mass: 2, position: [0.9, 0] });
const near = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const far = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, offset: [5, 0], density: 1, contributesMass: false });
step(world, 0.01);
console.log(getBodyContacts(world, body).length);
console.log(getBodyContacts(world, body)[0].key);
console.log(getColliderContacts(world, far).length);
console.log(getColliderContacts(world, near).length);
```
**Out[5]=**
```text
1
1:2
0
1
```

The listing is a fresh clone: edits to a returned pair disturb neither the world nor the next read.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0], linearVelocity: [-1, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const first = getColliderContacts(world, part);
first[0].impulses[0].normal = 123;
console.log(getColliderContacts(world, part)[0].impulses[0].normal !== 123);
const list = getColliderContacts(world, 1);
list.push(list[0]);
console.log(getColliderContacts(world, 1).length);
```
**Out[6]=**
```text
true
1
```

### Possible Issues

An unknown or removed collider handle is rejected with a liveness error before any listing.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
try {
  getColliderContacts(world, 3);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
removeCollider(world, part);
try {
  getColliderContacts(world, part);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: unknown collider 3
RangeError: unknown collider 2
```

A pair whose response was suppressed with preSolve is still listed, but its impulse list is empty.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01, { preSolve: () => false });
const contacts = getColliderContacts(world, part);
console.log(contacts.length);
console.log(contacts[0].impulses.length);
```
**Out[8]=**
```text
1
0
```

## See Also

See [`getBodyContacts`](getBodyContacts.md) for the body-level view of the same listing, [`getSensorOverlaps`](getSensorOverlaps.md) and [`querySensorOverlaps`](querySensorOverlaps.md) for the sensor visitors this listing omits, and [`stepWithReports`](stepWithReports.md) for the solved contacts of one step.

[`getBodyContacts`](getBodyContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`querySensorOverlaps`](querySensorOverlaps.md) · [`stepWithReports`](stepWithReports.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L131)

<!-- END GENERATED -->
