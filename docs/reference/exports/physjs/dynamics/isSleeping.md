[PhysJS Reference](../../index.md) / [Dynamics](index.md) / isSleeping

# isSleeping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/sleep.ts:166`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/sleep.ts#L166)

**Usage**

```ts
isSleeping(world, body)
```

`isSleeping(world, body)` returns `true` when the body is asleep, and `false` if not.

## Import

```ts
import { isSleeping } from '@danielsimonjr/physjs';
```

## Details

- A dynamic body falls asleep when its speeds stay at or below the limits for the sleep time. The defaults are 0.05 m/s, 0.05 rad/s and 0.5 s.
- The step then sets its velocities to zero and skips it. A `sleep` event is queued.
- `step` and `sleepBody` never put a static or kinematic body to sleep.
- The world option `solver.sleeping: false`, or the body option `canSleep: false`, stops the automatic sleep. `sleepBody` still works.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function isSleeping(world: World, body: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyImpulse, createWorld, getLinearVelocity, isSleeping, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A new body is awake.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const asleep = isSleeping(world, body);
assert.equal(asleep, false);
console.log(asleep);
```
**Out[1]=**
```text
false
```

### Scope

A body at rest falls asleep after 0.5 s. It is awake after 0.4 s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
for (let i = 0; i < 4; i++) step(world, 0.1);
const early = isSleeping(world, body);
for (let i = 0; i < 2; i++) step(world, 0.1);
const late = isSleeping(world, body);
assert.deepEqual([early, late], [false, true]);
console.log([early, late]);
```
**Out[2]=**
```text
[false,true]
```

### Properties and Relations

An impulse wakes the body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
applyImpulse(world, body, [1, 0]);
const asleep = isSleeping(world, body);
assert.equal(asleep, false);
console.log(asleep);
```
**Out[3]=**
```text
false
```

### Possible Issues

A slow body also falls asleep. A speed of 0.04 m/s is below the limit, so the body sleeps and stops after 0.5 s: it is awake at 0.4 s and asleep at 0.6 s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [0.04, 0] });
for (let i = 0; i < 4; i++) step(world, 0.1);
assert.equal(isSleeping(world, body), false);
for (let i = 0; i < 2; i++) step(world, 0.1);
const result = { asleep: isSleeping(world, body), v: getLinearVelocity(world, body)[0] };
assert.deepEqual(result, { asleep: true, v: 0 });
console.log(result);
```
**Out[4]=**
```text
{"asleep":true,"v":0}
```

A handle carries no world identity. The handle from world `a` reads the state of the unrelated sleeping body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
sleepBody(b, other);
const states = [isSleeping(a, fromA), isSleeping(b, fromA)];
assert.deepEqual(states, [false, true]);
console.log(states);
```
**Out[5]=**
```text
[false,true]
```

## See Also

See [`sleepBody`](../world/sleepBody.md) and [`wakeBody`](wakeBody.md) to change the state, [`setBodySolverOptions`](../world/setBodySolverOptions.md) for the limits, and [`drainEvents`](../world/drainEvents.md) for the events.

[`sleepBody`](../world/sleepBody.md) · [`wakeBody`](wakeBody.md) · [`setBodySolverOptions`](../world/setBodySolverOptions.md) · [`drainEvents`](../world/drainEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/sleep.ts#L166`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/sleep.ts#L166)

<!-- END GENERATED -->
