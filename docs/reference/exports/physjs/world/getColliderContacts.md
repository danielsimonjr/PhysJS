[PhysJS Reference](../../index.md) / [World](index.md) / getColliderContacts

# getColliderContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L131)

**Usage**

```ts
getColliderContacts(world, collider)
```

`getColliderContacts(world, collider)` returns the solid contact pairs of one collider that the last detection pass recorded, as an array of `ActiveContact` records.

## Import

```ts
import { getColliderContacts } from '@danielsimonjr/physjs';
```

## Details

- The records have the same form as the records of `getBodyContacts`: `colliderA`, `colliderB`, `bodyA`, `bodyB`, `key` and `impulses`, and `silentStart: true` when no begin event was emitted for the pair. `colliderA` is the lower collider handle.
- The given collider can be `colliderA` or `colliderB`. Compare the handles to find the other side.
- The function reads stored data and does not run a collision query.
- A step detects contacts at the poses that the bodies have at the start of the step. It moves the bodies after that. The list therefore describes the poses before the motion, and a later `setPosition` does not change it.
- A pair is recorded only when at least one contact point has a depth of 0 or more.
- A sensor has no solid contacts, so the result for a sensor is an empty array. Pairs with a disabled collider or a disabled body are also omitted.
- The result for a disabled collider is an empty array. The call does not throw, because the collider is still live.
- The records are copies. A change to a returned record does not change the world.
- A collider handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live collider of `world`. The call then uses that collider and does not throw. A handle that names no live collider of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getColliderContacts(world: World, collider: ColliderHandle): ActiveContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, createWorld, getBodyContacts, getColliderContacts, removeCollider, setColliderEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball rests on a floor. The floor collider has 1 contact, and the other side is the ball collider.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const ground = addBody(world, { type: 'static', position: [0, -1] });
const floor = addCollider(world, ground, { shape: { type: 'rectangle', halfExtents: [5, 1] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0, 0.5] });
const part = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 1 / 60);
const contacts = getColliderContacts(world, floor);
assert.equal(contacts.length, 1);
assert.equal(contacts[0].colliderB, part);
console.log(contacts.length);
```
**Out[1]=**
```text
1
```

### Scope

A collider list is narrower than a body list. One of the 2 feet of a table stands on a block, so the counts are 1 and 0.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'static', position: [-1, -1] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.5, 0.75] }, density: 1 });
const table = addBody(world, { type: 'dynamic' });
const feet = addColliders(
  world,
  table,
  [-1, 1].map((x) => ({ shape: { type: 'circle', radius: 0.25 }, density: 1, offset: [x, 0] }))
);
step(world, 0.01);
const counts = feet.map((foot) => getColliderContacts(world, foot).length);
assert.deepEqual(counts, [1, 0]);
assert.equal(getBodyContacts(world, table).length, 1);
console.log(counts);
```
**Out[2]=**
```text
[1,0]
```

### Properties and Relations

`preSolve` can suppress the response of a pair. The pair stays in the list, and its impulse list has 0 entries.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const parts = [0, 0.9].map((x) => {
  const body = addBody(world, { type: 'dynamic', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
});
step(world, 0.01, { preSolve: () => false });
const contacts = getColliderContacts(world, parts[0]);
assert.equal(contacts.length, 1);
assert.equal(contacts[0].impulses.length, 0);
console.log({ pairs: contacts.length, impulses: contacts[0].impulses.length });
```
**Out[3]=**
```text
{"pairs":1,"impulses":0}
```

A `filter` hook removes the pair from the pass, so the list has 0 records.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const parts = [0, 0.9].map((x) => {
  const body = addBody(world, { type: 'dynamic', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
});
step(world, 0.01, { filter: () => false });
const count = getColliderContacts(world, parts[0]).length;
assert.equal(count, 0);
console.log(count);
```
**Out[4]=**
```text
0
```

### Possible Issues

A disabled collider is live and reports 0 contacts. A removed collider throws a `RangeError`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const parts = [0, 0.9].map((x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
});
const ball = addBody(world, { type: 'dynamic', position: [0.45, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
assert.equal(getColliderContacts(world, parts[0]).length, 1);
setColliderEnabled(world, parts[0], false);
const disabled = getColliderContacts(world, parts[0]).length;
assert.equal(disabled, 0);
removeCollider(world, parts[1]);
assert.throws(() => getColliderContacts(world, parts[1]), RangeError);
console.log(disabled);
```
**Out[5]=**
```text
0
```

A collider handle carries no world identity. A handle from world `a` reads the 1 contact of an unrelated collider of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const fromA = addCollider(a, addBody(a, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = createWorld({ dims: 2, gravity: [0, 0] });
for (const x of [0, 0.9]) {
  const body = addBody(b, { type: 'dynamic', position: [x, 0] });
  addCollider(b, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
step(b, 0.01);
const count = getColliderContacts(b, fromA).length;
assert.equal(count, 1);
console.log(count);
```
**Out[6]=**
```text
1
```

## See Also

See [`getBodyContacts`](getBodyContacts.md) for all contacts of a body, [`getSensorOverlaps`](getSensorOverlaps.md) for sensors, [`findContacts`](../collision/findContacts.md) for a new query at the current poses, [`setColliderEnabled`](setColliderEnabled.md), and [`step`](step.md).

[`getBodyContacts`](getBodyContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`findContacts`](../collision/findContacts.md) · [`setColliderEnabled`](setColliderEnabled.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L131)

<!-- END GENERATED -->
