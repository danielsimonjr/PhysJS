[PhysJS Reference](../../index.md) / [World](index.md) / drainEvents

# drainEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/events.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/events.ts#L25)

**Usage**

```ts
drainEvents(world)
```

`drainEvents(world)` returns the events that completed steps queued in `world.events`, oldest first, and clears the queue.

## Import

```ts
import { drainEvents } from '@danielsimonjr/physjs';
```

## Details

- `step` queues events in `world.events`. `drainEvents` splices the whole queue out, so the return value is a fresh array, a second call returns `[]`, and undrained events accumulate until a call reads them.
- Each event names a pair or one body. Pair events carry `colliderA` (the lower handle), `colliderB` (the higher), `bodyA` and `bodyB`. The body events `wake` and `sleep` carry `body`.
- A solid pair queues `contactBegin` when it starts touching and `contactEnd` when it stops. A pair touches while any manifold point has depth >= 0; points inside the margin only do not count. Transitions report for every pair by default. If either collider carries an `activeEvents` mask, the pair reports only when the union of the two masks includes `COLLISION_EVENTS`.
- When either collider is a sensor, `sensorBegin`/`sensorEnd` replace the contact transitions. A sensor pair skips the impulse solve, so velocities are unchanged by an overlap.
- `hit` and `contactForce` are solved-impact reports that queue once per touching pair per step, after the transitions. `hit` reports one record at the fastest approaching manifold point: `point`, the world-frame unit `normal` from A toward B, `approachSpeed` in m/s measured before the impulse solve, and `normalImpulse` in N s. `contactForce` reports `totalForce` in N, `totalForceMagnitude` in N, `maxForceDirection` and `maxForceMagnitude` in N, and `pointCount`.
- `hitSpeedThreshold` on either collider enables `hit` reports for the pair, and the smaller threshold of the pair sets the bar. `contactForceThreshold` works the same way; a collider that carries an `activeEvents` mask contributes its threshold only when the mask includes `CONTACT_FORCE_EVENTS`, otherwise Infinity. While both thresholds of a pair stay at their defaults (Infinity), the pair queues no impact records.
- If a collider is removed or disabled, only a pair that was announced before queues its end event.
- Related: `step` queues the events; `setActiveEvents` selects which pairs report transitions; `setSensor` makes a collider a sensor; `setColliderEventThresholds` sets the impact thresholds; stepper factories such as `createWasmStepper` and `createParallelStepper` queue the same records.

### TypeScript signatures

```ts
function drainEvents(world: World): PhysicsEvent[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, drainEvents, getLinearVelocity, removeBody, setBodyEnabled, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Two balls in a zero-gravity 2-D world close at 4 m/s; the first step queues a begin, a hit and a force report.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
addCollider(world, a, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  restitution: 0.75,
  hitSpeedThreshold: 2.5,
});
const b = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
addCollider(world, b, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  restitution: 0.75,
  contactForceThreshold: 100,
});
step(world, 1 / 120);
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)));
```
**Out[1]=**
```text
["contactBegin","hit","contactForce"]
```

Read the records: `colliderA` is the lower handle, the hit normal points from A toward B, and `approachSpeed` is the closing speed in m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
const colliderA = addCollider(world, a, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  restitution: 0.75,
  hitSpeedThreshold: 2.5,
});
const b = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
addCollider(world, b, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  restitution: 0.75,
  contactForceThreshold: 100,
});
step(world, 1 / 120);
const [begin, hit, force] = drainEvents(world);
console.log(JSON.stringify([
  begin.type,
  begin.colliderA === colliderA,
  begin.bodyB === b,
  hit.type,
  hit.normal[0],
  hit.approachSpeed,
  force.type,
  force.totalForce[0] === force.totalForceMagnitude,
  force.maxForceMagnitude === force.totalForceMagnitude,
]));
```
**Out[2]=**
```text
["contactBegin",true,true,"hit",1,4,"contactForce",true,true]
```

### Scope

A sensor pair queues `sensorBegin` on step, nothing while the overlap persists, and `sensorEnd` when the sensor body is disabled.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
addCollider(world, support, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  sensor: true,
});
const visitor = addBody(world, { type: 'dynamic', position: [0, 0.95], linearVelocity: [-1, 0] });
addCollider(world, visitor, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const first = drainEvents(world).map((e) => e.type);
const speed = getLinearVelocity(world, visitor)[0];
step(world, 0.01);
const repeat = drainEvents(world).length;
setBodyEnabled(world, support, false);
step(world, 0.01);
console.log(JSON.stringify([first, speed, repeat, drainEvents(world).map((e) => e.type)]));
```
**Out[3]=**
```text
[["sensorBegin"],-1,0,["sensorEnd"]]
```

Two steps without a drain keep all four records: the drain returns them oldest first and leaves the queue empty.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
addCollider(world, a, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  restitution: 0.75,
  hitSpeedThreshold: 2.5,
});
const b = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
addCollider(world, b, {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
  friction: 0,
  restitution: 0.75,
  contactForceThreshold: 100,
});
step(world, 1 / 120);
step(world, 1 / 120);
const events = drainEvents(world).map((e) => e.type);
console.log(JSON.stringify([events, drainEvents(world).length, world.events.length]));
```
**Out[4]=**
```text
[["contactBegin","hit","contactForce","contactEnd"],0,0]
```

### Properties and Relations

Transitions queue on their own; `hitSpeedThreshold` and `contactForceThreshold` decide whether `hit` and `contactForce` join them.

**In[5]:=**
```ts
const impact = (speed, force) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const a = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
  addCollider(world, a, {
    shape: { type: 'circle', radius: 0.5 },
    density: 1,
    friction: 0,
    restitution: 0.75,
    ...(speed !== null && { hitSpeedThreshold: speed }),
  });
  const b = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
  addCollider(world, b, {
    shape: { type: 'circle', radius: 0.5 },
    density: 1,
    friction: 0,
    restitution: 0.75,
    ...(force !== null && { contactForceThreshold: force }),
  });
  step(world, 1 / 120);
  return drainEvents(world).map((e) => e.type);
};
console.log(JSON.stringify([impact(2.5, 100), impact(5, 400)]));
```
**Out[5]=**
```text
[["contactBegin","hit","contactForce"],["contactBegin"]]
```

Two pairs that touch in one step queue two begins, oldest first; the drain splices `world.events` down to zero.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
for (const x of [-2, 2]) {
  const ground = addBody(world, { type: 'static', position: [x, -0.5, 0] });
  addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.45, 0] });
  addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
}
step(world, 0.01);
const types = drainEvents(world).map((e) => e.type);
console.log(JSON.stringify([types, world.events.length]));
```
**Out[6]=**
```text
[["contactBegin","contactBegin"],0]
```

### Possible Issues

A second drain returns `[]`, an edit queues nothing by itself, and the end event appears only on the step after the separation.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
addCollider(world, support, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.95] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const first = drainEvents(world).length;
const repeat = drainEvents(world).length;
setPosition(world, body, [4, 0]);
const pending = drainEvents(world).length;
step(world, 0.01);
console.log(JSON.stringify([first, repeat, pending, drainEvents(world).map((e) => e.type)]));
```
**Out[7]=**
```text
[1,0,0,["contactEnd"]]
```

Removing one body of an announced pair still queues the end event on the next step.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
addCollider(world, support, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.95] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
drainEvents(world);
removeBody(world, support);
step(world, 0.01);
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)));
```
**Out[8]=**
```text
["contactEnd"]
```

## See Also

See [`step`](step.md) for when events queue, [`setActiveEvents`](setActiveEvents.md) for transition subscriptions, [`setSensor`](setSensor.md) for sensor overlaps, and [`setColliderEventThresholds`](setColliderEventThresholds.md) for hit and contact-force thresholds.

[`step`](step.md) · [`setActiveEvents`](setActiveEvents.md) · [`setSensor`](setSensor.md) · [`setColliderEventThresholds`](setColliderEventThresholds.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/events.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/events.ts#L25)

<!-- END GENERATED -->
