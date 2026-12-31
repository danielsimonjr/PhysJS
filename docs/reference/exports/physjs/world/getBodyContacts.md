[PhysJS Reference](../../index.md) / [World](index.md) / getBodyContacts

# getBodyContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L125)

**Usage**

```ts
getBodyContacts(world, body)
```

`getBodyContacts(world, body)` lists the non-sensor contact pairs of one body accepted by the last detection pass, each with its solver pair key and warm-start impulses.

## Import

```ts
import { getBodyContacts } from '@danielsimonjr/physjs';
```

## Details

- The listing reads `world.solver.touching`, the pair map written by the last detection pass, and reports each pair whose key does not start with `sensor:` and which names the body. Every read retests liveness: a pair whose collider was removed (`removeCollider`), disabled (`setColliderEnabled`), or switched to sensor (`setSensor`), or whose body was disabled with `setBodyEnabled`, drops from the listing at once, while the underlying map is only rewritten at the next `step`.
- Each element is `{ colliderA, colliderB, bodyA, bodyB, key, impulses }`. `colliderA` holds the lower collider handle and `colliderB` the higher one; `bodyA` and `bodyB` are the owning bodies. `key` is the solver pair key `"<colliderA>:<colliderB>"`, reused if the same colliders meet again.
- `impulses` is a structured clone of the solver's warm-start cache entry for the pair key, one `CachedImpulse` per contact point (one point between two circles). `normal` and `tangent` carry the accumulated normal and tangential impulses in N·s. A pair whose response was suppressed with `preSolve: () => false` is still listed but has an empty impulse list; the `filter` hook excludes a pair from detection entirely, so a filtered pair is not listed at all.
- Both bodies of a pair report equal element content, so `getBodyContacts(world, a)` and `getBodyContacts(world, b)` on the two sides of one pair compare `toEqual`; a body with several colliders collects the pairs of all of them, and [`getColliderContacts`](getColliderContacts.md) slices the same list by collider.
- The listing is a fresh clone on every read: mutating a returned pair or its impulses leaves the world state untouched (the test suite proves this with `checksum`). The listing is empty before the first `step`, for a body with no collider attached, and for a body whose only neighbours are sensors, which [`getSensorOverlaps`](getSensorOverlaps.md) instead reports.
- The body handle is validated with `requireSlot` before anything is listed: a stale handle raises `RangeError: body handle <h> is stale or not from this world`. The guard reads the body slot table only, so a handle from another world whose packed index and generation coincide with a live slot is accepted.
- A pair carried over from an earlier pass without a fresh begin event is marked `silentStart: true`, the marker that suppresses an unmatched `contactEnd` when one side is removed.

### TypeScript signatures

```ts
function getBodyContacts(world: World, body: BodyHandle): ActiveContact[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, drainEvents, getBodyContacts, getColliderContacts, getSensorOverlaps, removeBody, setColliderEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

List a pair before and after one step, and read its fields.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(getBodyContacts(world, mover).length);
step(world, 0.01);
const contacts = getBodyContacts(world, mover);
console.log(contacts.length);
console.log(contacts[0].key);
console.log(contacts[0].colliderA, contacts[0].colliderB);
console.log(contacts[0].bodyA, contacts[0].bodyB);
console.log(getBodyContacts(world, ground).length);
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
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0], linearVelocity: [-1, 0] });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const [contact] = getBodyContacts(world, mover);
console.log(contact.impulses.length);
console.log(contact.impulses[0].normal > 0);
```
**Out[2]=**
```text
1
true
```

### Scope

A sensor pair is never listed by getBodyContacts; getSensorOverlaps still reports the visitor.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(drainEvents(world).map((e) => e.type).join(' '));
console.log(getBodyContacts(world, mover).length);
console.log(getSensorOverlaps(world, 1).length);
```
**Out[3]=**
```text
sensorBegin
0
1
```

A disabled collider is dropped from the listing at once, without a step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const cGround = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(getBodyContacts(world, mover).length);
setColliderEnabled(world, cGround, false);
console.log(getBodyContacts(world, mover).length);
```
**Out[4]=**
```text
1
0
```

### Properties and Relations

A body with two colliders collects the accepted pair; getColliderContacts slices the same listing by collider. The distant collider carries contributesMass: false, because a mass-contributing compound whose centre of mass sits off the body origin is rejected.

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
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0], linearVelocity: [-1, 0] });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const first = getBodyContacts(world, mover);
first[0].impulses[0].normal = 123;
console.log(getBodyContacts(world, mover)[0].impulses[0].normal !== 123);
const list = getBodyContacts(world, mover);
list.push(list[0]);
console.log(getBodyContacts(world, mover).length);
```
**Out[6]=**
```text
true
1
```

### Possible Issues

A stale handle is rejected before any listing: removeBody makes the handle unusable.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const mover = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
removeBody(world, mover);
try {
  getBodyContacts(world, mover);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: body handle 1 is stale or not from this world
```

A pair whose response was suppressed with preSolve is still listed, but its impulse list is empty.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01, { preSolve: () => false });
const contacts = getBodyContacts(world, mover);
console.log(contacts.length);
console.log(contacts[0].impulses.length);
```
**Out[8]=**
```text
1
0
```

The handle guard reads slots only: a handle from another world is accepted when its packed index and generation coincide with a live slot.

**In[9]:=**
```ts
const worldA = createWorld({ dims: 2, gravity: [0, 0] });
const borrowed = addBody(worldA, { type: 'dynamic', mass: 1 });
const worldB = createWorld({ dims: 2, gravity: [0, 0] });
addBody(worldB, { type: 'dynamic', mass: 1 });
console.log(getBodyContacts(worldB, borrowed).length);
```
**Out[9]=**
```text
0
```

## See Also

See [`getColliderContacts`](getColliderContacts.md) for the collider-level view of the same listing, [`getSensorOverlaps`](getSensorOverlaps.md) and [`querySensorOverlaps`](querySensorOverlaps.md) for the sensor pairs this listing omits, [`stepWithReports`](stepWithReports.md) for the solved contacts of one step, and [`drainEvents`](drainEvents.md) for the `contactBegin`/`contactEnd` transitions.

[`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`querySensorOverlaps`](querySensorOverlaps.md) · [`stepWithReports`](stepWithReports.md) · [`drainEvents`](drainEvents.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L125)

<!-- END GENERATED -->
