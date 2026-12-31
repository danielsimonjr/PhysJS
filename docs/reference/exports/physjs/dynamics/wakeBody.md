[PhysJS Reference](../../index.md) / [Dynamics](index.md) / wakeBody

# wakeBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/sleep.ts:121`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/sleep.ts#L121)

**Usage**

```ts
wakeBody(world, body)
```

`wakeBody(world, body)` wakes the body that `handle` names: if it slept, the asleep flag clears and a `wake` event is queued, and in every case the sleep timer restarts at zero.

## Import

```ts
import { wakeBody } from '@danielsimonjr/physjs';
```

## Details

- The return value is `void` (no output). The call touches only the named body: no contact-driven wake wave runs, and no neighbour wakes.
- A sleeping body has its linear and angular velocities zeroed and `step` skips it. Waking it makes it integrate again from motionless state: wakeBody writes no motion value, unlike a setter such as `setLinearVelocity`, which wakes the body and also writes the value.
- The sleep timer is cleared even when the body is already awake, so the call delays the body's natural next sleep. Waking an awake body queues no event.
- A `wake` event `{ type: 'wake', body }` is queued into `world.events` only when the body actually slept. Read queued events with `drainEvents`.
- Any live handle is accepted, including static and kinematic bodies; since only dynamic bodies fall asleep naturally, waking them is a no-op apart from the timer reset. `sleepBody` refuses non-dynamic bodies, so they cannot be awake-event sources here.
- The handle is checked first. Throws `RangeError` when the handle is stale (the body was removed) or does not belong to this world. Nothing is written when the check fails.
- The solver option `sleeping: false` only stops `step` from putting bodies to sleep; it does not stop wakeBody or its `wake` event.
- Related: `sleepBody` (the inverse call), `isSleeping` (the query), `drainEvents` (where the `wake` event appears), `step` (which runs the contact wave that wakes sleepers touched by awake movers).

### TypeScript signatures

```ts
function wakeBody(world: World, body: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyForce, createWorld, drainEvents, getPosition, isSleeping, removeBody, sleepBody, step, wakeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Sleep a body, then wake it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const sleeping = isSleeping(world, body);
wakeBody(world, body);
console.log(JSON.stringify([sleeping, isSleeping(world, body)]));
```
**Out[1]=**
```text
[true,false]
```

A `wake` event is queued only when the body actually slept.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
wakeBody(world, body);
const whenAwake = drainEvents(world).map((e) => e.type);
sleepBody(world, body);
wakeBody(world, body);
const whenAsleep = drainEvents(world).map((e) => e.type);
console.log(JSON.stringify([whenAwake, whenAsleep]));
```
**Out[2]=**
```text
[[],["sleep","wake"]]
```

### Scope

The sleep timer restarts at zero, also for an awake body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
world.bodies.fields.sleepTimer[0] = 0.4;
wakeBody(world, body);
console.log(world.bodies.fields.sleepTimer[0]);
```
**Out[3]=**
```text
0
```

`step` skips a sleeping body; after wakeBody the body integrates again.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0] });
const b = addBody(world, { type: 'dynamic', linearVelocity: [1, 0], position: [10, 0] });
sleepBody(world, a);
step(world, 1);
const frozen = getPosition(world, a);
wakeBody(world, a);
applyForce(world, a, [2, 0]);
step(world, 1);
console.log(JSON.stringify([frozen, getPosition(world, a), getPosition(world, b)]));
```
**Out[4]=**
```text
[[0,0],[2,0],[12,0]]
```

### Properties and Relations

Waking writes no motion value: the zeros that sleepBody set stay in place.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 1] });
sleepBody(world, body);
wakeBody(world, body);
const { linearVelocity, force, torque } = world.bodies.fields;
console.log(JSON.stringify([Array.from(linearVelocity.slice(0, 2)), Array.from(force.slice(0, 2)), torque[2]]));
```
**Out[5]=**
```text
[[0,0],[0,0],0]
```

wakeBody names exactly one body; other sleepers stay asleep.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, a);
sleepBody(world, b);
wakeBody(world, a);
console.log(JSON.stringify([isSleeping(world, a), isSleeping(world, b)]));
```
**Out[6]=**
```text
[false,true]
```

### Possible Issues

A removed body has a stale handle.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  wakeBody(world, body);
} catch (e) {
  console.log(e.name);
}
```
**Out[7]=**
```text
RangeError
```

Waking an already-awake body queues no event, but still restarts the timer.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
wakeBody(world, body);
world.bodies.fields.sleepTimer[0] = 0.9;
wakeBody(world, body);
console.log(JSON.stringify([drainEvents(world).length, world.bodies.fields.sleepTimer[0]]));
```
**Out[8]=**
```text
[0,0]
```

## See Also

See [`sleepBody`](sleepBody.md) for the inverse call, [`isSleeping`](isSleeping.md) to query the state, [`drainEvents`](drainEvents.md) to read the `wake` event, and [`step`](step.md) for the contact wave that wakes sleepers.

[`sleepBody`](../world/sleepBody.md) · [`isSleeping`](isSleeping.md) · [`drainEvents`](../world/drainEvents.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/sleep.ts#L121`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/sleep.ts#L121)

<!-- END GENERATED -->
