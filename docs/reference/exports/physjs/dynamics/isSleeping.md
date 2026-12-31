[PhysJS Reference](../../index.md) / [Dynamics](index.md) / isSleeping

# isSleeping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/sleep.ts:116`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/sleep.ts#L116)

**Usage**

```ts
isSleeping(world, body)
```

`isSleeping(world, body)` reports whether a body is asleep: `true` when its speed stayed under the solver thresholds (`sleepLinearSpeed`, `sleepAngularSpeed`: m/s, rad/s) for `sleepTime` seconds (s) and `step` put it to sleep, or from a direct `sleepBody` call.

## Import

```ts
import { isSleeping } from '@danielsimonjr/physjs';
```

## Details

- The report reads one boolean: `world.bodies.fields.asleep[slot] === 1`, resolved through `requireSlot`. `false` is also the answer for every body still accumulating rest, so a body that is merely slow but above the speed thresholds never reports `true`.
- `updateSleep`, run at the end of every `step`, is the automatic writer: a dynamic body whose linear and angular speed stayed at or under its thresholds (defaults `0.05` m/s and `0.05` rad/s from `SOLVER_DEFAULTS`) for `sleepTime` seconds (default `0.5` s) has its flag set, its linear and angular velocity zeroed, and a `sleep` event queued. The timer is the body's `sleepTimer` column, in seconds (s).
- Only dynamic bodies sleep. `updateSleep` skips bodies whose type is not `dynamic` (`static`, `kinematic-position`, `kinematic-velocity`), and `sleepBody` returns silently when the body type is not `dynamic`, so they always report `false`.
- Every waking path clears the flag through `wakeSlot`, which also resets the `sleepTimer` to zero: `wakeBody`, and every setter, load or solver call that touches the body, including `setBodyEnabled` in both directions, `setBodySolverOptions`, and loads applied to the body such as `applyImpulse` and `applyForce`. `wakeTouched` additionally wakes a sleeping body contacted by an awake moving body or a moving kinematic body, and repeats along the manifold list until the wave settles.
- A body with `canSleep: false` in its per-body solver options never falls asleep automatically: its sleep timer is reset at every step. The world-wide switch `solver.sleeping: false` disables automatic sleep for all bodies; `sleepBody` and `wakeBody` keep working either way.
- The handle is validated before any value is read. `removeBody` makes the handle stale, and a stale or foreign handle raises `RangeError: body handle <h> is stale or not from this world`.

### TypeScript signatures

```ts
function isSleeping(world: World, body: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, drainEvents, isBodyEnabled, isSleeping, removeBody, setBodyEnabled, setBodySolverOptions, sleepBody, step, wakeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the flag on a body put to sleep with sleepBody.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
console.log(isSleeping(world, body));
sleepBody(world, body);
console.log(isSleeping(world, body));
```
**Out[1]=**
```text
false
true
```

Wake the body with wakeBody and read the flag again.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
console.log(isSleeping(world, body));
wakeBody(world, body);
console.log(isSleeping(world, body));
```
**Out[2]=**
```text
true
false
```

### Scope

Static and kinematic bodies never sleep, and sleepBody silently ignores them.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
sleepBody(world, ground);
console.log(isSleeping(world, ground));
const mover = addBody(world, { type: 'kinematic-velocity' });
sleepBody(world, mover);
console.log(isSleeping(world, mover));
```
**Out[3]=**
```text
false
false
```

Automatic sleep also writes the flag: with sleepTime 0 a resting dynamic body is asleep at its first step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { sleepTime: 0 } });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.1);
console.log(isSleeping(world, body));
```
**Out[4]=**
```text
true
```

solver.sleeping: false stops automatic sleep at every step; sleepBody still works.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { sleeping: false } });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.1);
step(world, 0.1);
console.log(isSleeping(world, body));
sleepBody(world, body);
console.log(isSleeping(world, body));
```
**Out[5]=**
```text
false
true
```

### Properties and Relations

Automatic sleep is skipped for a body whose per-body option canSleep is false; restoring the option lets the timer accumulate again.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { sleepTime: 0 } });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { canSleep: false });
step(world, 0.1);
console.log(isSleeping(world, body));
setBodySolverOptions(world, body, { canSleep: true });
step(world, 0.1);
console.log(isSleeping(world, body));
```
**Out[6]=**
```text
false
true
```

The flag drives the event stream: sleepBody queues a sleep event and wakeBody queues a wake event for the same body.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
wakeBody(world, body);
console.log(drainEvents(world).map((e) => e.type).join(' '));
```
**Out[7]=**
```text
sleep wake
```

### Possible Issues

Pausing a body wakes it: a disabled body never reports sleeping.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
console.log(isSleeping(world, body), isBodyEnabled(world, body));
setBodyEnabled(world, body, false);
console.log(isSleeping(world, body), isBodyEnabled(world, body));
```
**Out[8]=**
```text
true true
false false
```

The handle is checked first: a removed body's handle is stale, so the question is rejected instead of answered.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
removeBody(world, body);
try {
  isSleeping(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`sleepBody`](sleepBody.md) and [`wakeBody`](wakeBody.md) for the direct writers of the flag this function reads, [`setBodySolverOptions`](setBodySolverOptions.md) for `canSleep` and the per-body sleep thresholds, [`isBodyEnabled`](isBodyEnabled.md) for the paused state that always answers `false`, and [`drainEvents`](drainEvents.md) for the `sleep` and `wake` events the flag transitions queue.

[`sleepBody`](../world/sleepBody.md) · [`wakeBody`](wakeBody.md) · [`setBodySolverOptions`](../world/setBodySolverOptions.md) · [`isBodyEnabled`](../world/isBodyEnabled.md) · [`drainEvents`](../world/drainEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/sleep.ts#L116`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/sleep.ts#L116)

<!-- END GENERATED -->
