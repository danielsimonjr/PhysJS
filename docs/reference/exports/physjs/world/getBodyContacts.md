[PhysJS Reference](../../index.md) / [World](index.md) / getBodyContacts

# getBodyContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/observations.ts#L125)

**Usage**

```ts
getBodyContacts(world, body)
```

`getBodyContacts(world, body)` returns the solid contact pairs of `body` that the last detection pass recorded, as an array of `ActiveContact` records.

## Import

```ts
import { getBodyContacts } from '@danielsimonjr/physjs';
```

## Details

- Each record has `colliderA`, `colliderB`, `bodyA`, `bodyB`, `key` and `impulses`. A record also has `silentStart: true` when no begin event was emitted for the pair. `colliderA` is the lower collider handle.
- `key` is the text `colliderA:colliderB`. The solver uses it as the pair key.
- `impulses` holds one entry for each cached contact point. `normal` and `tangent` are accumulated impulses in N s, and `position` is a world point in metres with 3 components.
- The function reads stored data. It does not run a collision query. A world with no step yet gives an empty array.
- A step detects contacts at the poses that the bodies have at the start of the step. It moves the bodies after that. The list therefore describes the poses before the motion, and a later `setPosition` does not change it.
- A pair is recorded only when at least one contact point has a depth of 0 or more. A pair that is only inside the contact margin of 0.02 m is not recorded.
- A pair is omitted when it involves a sensor, a disabled collider or a collider of a disabled body, or when one of its colliders was removed.
- `impulses` is empty when a `preSolve` hook suppressed the response. It is also empty after an ordinary step of a world with `warmStart: false`. It is also empty for a pair in which no body is dynamic and awake, for example a sleeping body on a static floor.
- The records are copies. A change to a returned record does not change the world.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodyContacts(world: World, body: BodyHandle): ActiveContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodyContacts, getLinearVelocity, getMass, getSensorOverlaps, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball moves into a wall. The wall body and the ball body report the same pair, with the key `1:2`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.99, 0], linearVelocity: [-1, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const contacts = getBodyContacts(world, ball);
assert.equal(contacts.length, 1);
assert.equal(contacts[0].key, '1:2');
assert.deepEqual(getBodyContacts(world, wall), contacts);
console.log(contacts.map((c) => c.key));
```
**Out[1]=**
```text
["1:2"]
```

### Scope

A body can have several contacts. A ball in a corner touches the floor and the wall, so the count is 2.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const solid = (position, halfExtents) => {
  const body = addBody(world, { type: 'static', position });
  addCollider(world, body, { shape: { type: 'box', halfExtents }, density: 1 });
  return body;
};
const floor = solid([0, -1, 0], [5, 1, 5]);
const wall = solid([-1, 5, 0], [1, 5, 5]);
const ball = addBody(world, { type: 'dynamic', position: [0.49, 0.49, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
step(world, 0.01);
const others = getBodyContacts(world, ball).map((c) => c.bodyA);
assert.deepEqual(others, [floor, wall]);
console.log(others.length);
```
**Out[2]=**
```text
2
```

### Properties and Relations

The normal impulse stops the ball. It equals the mass times the change of velocity, in N s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { baumgarte: 0 } });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.99, 0], linearVelocity: [-1, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const mass = getMass(world, ball);
step(world, 0.01);
const change = getLinearVelocity(world, ball)[0] - -1;
const impulse = getBodyContacts(world, ball)[0].impulses[0].normal;
assert.ok(Math.abs(impulse - mass * change) < 1e-9);
assert.ok(Math.abs(change - 1) < 1e-9);
console.log(change.toFixed(6));
```
**Out[3]=**
```text
1.000000
```

Sensor pairs go to `getSensorOverlaps`. The body list has 0 records and the sensor list has 1 collider.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const ball = addBody(world, { type: 'dynamic' });
const part = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const contacts = getBodyContacts(world, ball);
const visitors = getSensorOverlaps(world, sensor);
assert.equal(contacts.length, 0);
assert.deepEqual(visitors, [part]);
console.log({ contacts: contacts.length, visitors: visitors.length });
```
**Out[4]=**
```text
{"contacts":0,"visitors":1}
```

### Possible Issues

The list is a record of the last pass. After a move of 9 m it still has 1 contact, and the next step clears it.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.99, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
setPosition(world, ball, [9.99, 0]);
const stale = getBodyContacts(world, ball).length;
step(world, 0.01);
const fresh = getBodyContacts(world, ball).length;
assert.deepEqual([stale, fresh], [1, 0]);
console.log({ stale, fresh });
```
**Out[5]=**
```text
{"stale":1,"fresh":0}
```

A handle carries no world identity. A handle from world `a` reads the 1 contact of an unrelated body of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'static' });
const b = createWorld({ dims: 2, gravity: [0, 0] });
for (const x of [0, 0.9]) {
  const body = addBody(b, { type: 'dynamic', position: [x, 0] });
  addCollider(b, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
step(b, 0.01);
const count = getBodyContacts(b, fromA).length;
assert.equal(count, 1);
console.log(count);
```
**Out[6]=**
```text
1
```

## See Also

See [`getColliderContacts`](getColliderContacts.md) for the contacts of one collider, [`getSensorOverlaps`](getSensorOverlaps.md) for sensor pairs, [`findContacts`](../collision/findContacts.md) for a new query at the current poses, [`stepWithReports`](stepWithReports.md) for the solved points of one step, and [`step`](step.md).

[`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`findContacts`](../collision/findContacts.md) · [`stepWithReports`](stepWithReports.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/observations.ts#L125)

<!-- END GENERATED -->
