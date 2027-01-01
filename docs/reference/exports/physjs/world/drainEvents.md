[PhysJS Reference](../../index.md) / [World](index.md) / drainEvents

# drainEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/events.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/events.ts#L25)

**Usage**

```ts
drainEvents(world)
```

`drainEvents(world)` returns the events that were queued since the last call, oldest first, and empties the queue.

## Import

```ts
import { drainEvents } from '@danielsimonjr/physjs';
```

## Details

- The event types are `contactBegin`, `contactEnd`, `sensorBegin`, `sensorEnd`, `hit`, `contactForce`, `wake` and `sleep`.
- A pair event has `colliderA`, `colliderB`, `bodyA` and `bodyB`. A `wake` or `sleep` event has `body`.
- `step` queues events. Other functions also queue `wake` and `sleep` events, for example `sleepBody` and `applyImpulse`.
- The queue is part of the world, so `snapshot` saves it. It grows until you call this function. Call it after each step.
- A `hit` event needs a `hitSpeedThreshold` on a collider. A `contactForce` event needs a `contactForceThreshold` or the `CONTACT_FORCE_EVENTS` flag.
- The handles in the events belong to `world`. A handle holds no world identity: used with another world, it can name an unrelated live object. An event can also name a collider or a body that was removed later.

### TypeScript signatures

```ts
function drainEvents(world: World): PhysicsEvent[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, drainEvents, getBodyType, sleepBody, step, wakeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Two circles that overlap give 1 `contactBegin` event at the first step.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
for (const x of [0, 1.5]) addCollider(world, addBody(world, { type: 'dynamic', position: [x, 0] }), { shape, density: 1 });
step(world, 0.001);
const begins = drainEvents(world).filter((e) => e.type === 'contactBegin');
assert.equal(begins.length, 1);
assert.deepEqual([begins[0].colliderA, begins[0].colliderB], [1, 2]);
console.log(begins.length, begins[0].colliderA, begins[0].colliderB);
```
**Out[1]=**
```text
1 1 2
```

### Scope

A sensor gives `sensorBegin` instead of `contactBegin`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1, sensor: true });
addCollider(world, addBody(world, { type: 'dynamic', position: [1, 0] }), { shape, density: 1 });
step(world, 0.001);
const types = drainEvents(world).map((e) => e.type);
assert.deepEqual(types, ['sensorBegin']);
console.log(types);
```
**Out[2]=**
```text
["sensorBegin"]
```

### Properties and Relations

The call empties the queue. A second call returns 0 events.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const counts = [drainEvents(world).length, drainEvents(world).length];
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[3]=**
```text
[1,0]
```

### Possible Issues

Events collect in the queue until you drain it. After 3 sleep and wake cycles it has 6 events.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
for (let i = 0; i < 3; i++) {
  sleepBody(world, body);
  wakeBody(world, body);
}
const count = drainEvents(world).length;
assert.equal(count, 6);
console.log(count);
```
**Out[4]=**
```text
6
```

A handle in an event carries no world identity. The body 0 of a `sleep` event of world `a` also names the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
sleepBody(a, addBody(a, { type: 'dynamic', mass: 1 }));
addBody(b, { type: 'static' });
const [{ body }] = drainEvents(a);
const type = getBodyType(b, body);
assert.equal(body, 0);
assert.equal(type, 'static');
console.log(body, type);
```
**Out[5]=**
```text
0 static
```

## See Also

See [`step`](step.md), [`setActiveEvents`](setActiveEvents.md) and [`setColliderEventThresholds`](setColliderEventThresholds.md) to select events, and [`getBodyContacts`](getBodyContacts.md) for the current contacts.

[`step`](step.md) · [`setActiveEvents`](setActiveEvents.md) · [`setColliderEventThresholds`](setColliderEventThresholds.md) · [`getBodyContacts`](getBodyContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/events.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/events.ts#L25)

<!-- END GENERATED -->
