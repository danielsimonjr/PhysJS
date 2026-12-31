[PhysJS Reference](../../index.md) / [World](index.md) / sleepBody

# sleepBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L115)

**Usage**

```ts
sleepBody(world, body)
```

`sleepBody(world, body)` puts the dynamic body `body` names to sleep immediately: it zeroes the body's velocities and load accumulators, marks the body asleep so `step` skips it, and queues a `sleep` event.

## Import

```ts
import { sleepBody } from '@danielsimonjr/physjs';
```

## Details

- The call accepts only a dynamic body. A static, `kinematic-position` or `kinematic-velocity` body is left untouched and queues no event: the early return runs before the zeroing loop, so a checksum comparison is unchanged. The same silent return applies to a body that is already asleep, so a repeated call queues no second `sleep` event.
- The handle is resolved through `requireSlot` before the type check, so a removed or foreign handle throws `RangeError: body handle <n> is stale or not from this world` - the check runs first for every argument.
- Sleeping is immediate and uncoupled from the solver's sleep options: `sleepLinearSpeed` (m/s), `sleepAngularSpeed` (rad/s) and `sleepTime` (s) govern only the automatic `updateSleep` pass of `step`, and `canSleep: false` blocks only that pass. `sleepBody` runs no matter what those options say, so a body set with `setBodySolverOptions(world, body, { canSleep: false })` can still be put to sleep by hand.
- After the call `step` skips the body: the native integrator and the WASM stepper both leave its pose frozen, and the solver treats it as immovable. Contact detection still finds its manifolds, so contact pairs stay cached while the body sleeps.
- Waking clears the flag, resets the sleep timer to 0 and queues a `wake` event. The event fires only on the sleeping -> awake transition: `wakeSlot` returns before `emit` when the body is already awake, so a load on an awake body resets the sleep timer but queues no event. Waking comes from `wakeBody`, from any setter or load that touches the body (`applyImpulse`, `applyAngularImpulse`, `applyForce`, `applyTorque`, `setDamping`, `setGravityScale`, `setGravity` with its `wake` argument at its default `true`, `setAxisLocks`, `setMassProperties`, `setBodyType`, `setBodySolverOptions`), from collider edits that touch its manifolds, and during `step` from contact with an awake moving body or a moving kinematic body, including a wave along a jointed stack in one step.
- The call also zeroes the force (N) and torque (N m, one component about +z in a 2D world) accumulators, so a load queued between steps is discarded if `sleepBody` runs before the next `step`.
- Related: `wakeBody` reverses the state and emits `wake`, `isSleeping` reads the flag, `setBodySolverOptions` sets the automatic-sleep thresholds and `canSleep` used by `step`'s own `updateSleep` pass, and `step` skips the sleeper while it sleeps.

### TypeScript signatures

```ts
function sleepBody(world: World, body: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, applyForce, applyImpulse, createWorld, drainEvents, getAngularVelocity, getLinearVelocity, getPosition, isSleeping, removeBody, setBodySolverOptions, sleepBody, step, wakeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Sleep a moving body: the velocities are zeroed, the body reports asleep, and one `sleep` event is queued. The queue drains and clears, so the readout shows the whole queue.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: [3, 0], angularVelocity: [1] });
console.log(isSleeping(world, body));
sleepBody(world, body);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), linear: getLinearVelocity(world, body), angular: getAngularVelocity(world, body), events: drainEvents(world).map((e) => e.type) }));
```
**Out[1]=**
```text
false
{"sleeping":true,"linear":[0,0],"angular":[0],"events":["sleep"]}
```

A sleeping body is frozen: two steps under gravity leave its pose and velocity exactly at the values the call found. An awake body under 10 m/s^2 gravity starts a 1 m/s fall at the first step.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', position: [0, 5] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
sleepBody(world, body);
step(world, 0.1);
step(world, 0.1);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), position: getPosition(world, body), velocity: getLinearVelocity(world, body) }));
```
**Out[2]=**
```text
{"sleeping":true,"position":[0,5],"velocity":[0,0]}
```

### Scope

Only dynamic bodies sleep: a static ground and a moving `kinematic-velocity` body return without action and queue no event.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'circle', radius: 2 }, density: 1 });
const mover = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
sleepBody(world, ground);
sleepBody(world, mover);
console.log(JSON.stringify({ ground: isSleeping(world, ground), mover: isSleeping(world, mover), events: drainEvents(world).length }));
```
**Out[3]=**
```text
{"ground":false,"mover":false,"events":0}
```

The call overrides the solver options: a resting body with `canSleep: false` stays awake through a 1 s step, and `sleepBody` still sleeps it at once.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { canSleep: false });
step(world, 1);
console.log(isSleeping(world, body));
sleepBody(world, body);
console.log(isSleeping(world, body));
```
**Out[4]=**
```text
false
true
```

### Properties and Relations

`sleepBody` pairs with `wakeBody`: a repeated call on an already-asleep body queues no second `sleep` event, and waking clears the flag and queues exactly one `wake` event.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
sleepBody(world, body);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), events: drainEvents(world).map((e) => e.type) }));
wakeBody(world, body);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), events: drainEvents(world).map((e) => e.type) }));
```
**Out[5]=**
```text
{"sleeping":true,"events":["sleep"]}
{"sleeping":false,"events":["wake"]}
```

A load or impulse wakes the body as a side effect. An impulse of 1 N s on a 2 kg body starts 0.5 m/s (velocity change J/m), and the event queue records `sleep` then `wake`. A later `applyForce` resets the sleep timer but queues no event, because `wake` fires only on the sleeping -> awake transition.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
sleepBody(world, body);
applyImpulse(world, body, [1, 0]);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), velocity: getLinearVelocity(world, body), events: drainEvents(world).map((e) => e.type) }));
applyForce(world, body, [4, 0]);
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)));
```
**Out[6]=**
```text
{"sleeping":false,"velocity":[0.5,0],"events":["sleep","wake"]}
[]
```

### Possible Issues

Loads queued between steps are discarded: `applyForce` wakes the body and queues 10 N, but the follow-up `sleepBody` zeroes the force accumulator before any step applies it, so the velocity stays at rest.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
drainEvents(world);
applyForce(world, body, [10, 0]);
sleepBody(world, body);
step(world, 0.1);
console.log(JSON.stringify({ sleeping: isSleeping(world, body), velocity: getLinearVelocity(world, body), events: drainEvents(world).map((e) => e.type) }));
```
**Out[7]=**
```text
{"sleeping":true,"velocity":[0,0],"events":["wake","sleep"]}
```

The handle is verified through `requireSlot` first, so a removed body throws the stale-handle error of `requireSlot`.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  sleepBody(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`wakeBody`](wakeBody.md) for the explicit wake that clears the flag and emits `wake`, [`isSleeping`](isSleeping.md) for the flag read, [`setBodySolverOptions`](setBodySolverOptions.md) for the automatic-sleep thresholds and `canSleep` that `sleepBody` overrides, [`applyImpulse`](applyImpulse.md) and [`applyForce`](applyForce.md) for the loads that wake a sleeper as a side effect, and [`step`](step.md) for the pass that skips the sleeper.

[`wakeBody`](../dynamics/wakeBody.md) · [`isSleeping`](../dynamics/isSleeping.md) · [`setBodySolverOptions`](setBodySolverOptions.md) · [`applyImpulse`](../dynamics/applyImpulse.md) · [`applyForce`](../dynamics/applyForce.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L115)

<!-- END GENERATED -->
