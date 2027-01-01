[PhysJS Reference](../../index.md) / [Dynamics](index.md) / wakeBody

# wakeBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/sleep.ts:171`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/sleep.ts#L171)

**Usage**

```ts
wakeBody(world, body)
```

`wakeBody(world, body)` wakes a sleeping body and starts its sleep timer again.

## Import

```ts
import { wakeBody } from '@danielsimonjr/physjs';
```

## Details

- When the body was asleep, a `wake` event is queued. When it was awake, only the timer returns to zero.
- The velocities stay at zero, because the body lost them when it fell asleep.
- A body at rest falls asleep again after the sleep time, 0.5 s by default. Call the function in each frame, or set `canSleep: false`, to keep a body awake.
- On an awake dynamic body, the new timer delays its sleep. In the next step, the body also counts as moving, so it can wake sleeping bodies that it touches.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function wakeBody(world: World, body: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, drainEvents, getLinearVelocity, isSleeping, sleepBody, step, wakeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Wake a body.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
wakeBody(world, body);
const asleep = isSleeping(world, body);
assert.equal(asleep, false);
console.log(asleep);
```
**Out[1]=**
```text
false
```

### Scope

The queue has a `sleep` event and then a `wake` event.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
wakeBody(world, body);
const types = drainEvents(world).map((e) => e.type);
assert.deepEqual(types, ['sleep', 'wake']);
console.log(types);
```
**Out[2]=**
```text
["sleep","wake"]
```

### Properties and Relations

A call in each frame keeps the body awake for 1 s, which is longer than the sleep time.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
for (let i = 0; i < 10; i++) {
  wakeBody(world, body);
  step(world, 0.1);
}
const result = [world.steps, isSleeping(world, body)];
assert.deepEqual(result, [10, false]);
console.log(result);
```
**Out[3]=**
```text
[10,false]
```

### Possible Issues

The body does not get its old velocity back. It was 3 m/s and is 0 m/s after the wake.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0] });
sleepBody(world, body);
wakeBody(world, body);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [0, 0]);
console.log(v);
```
**Out[4]=**
```text
[0,0]
```

A handle carries no world identity. The handle from world `a` wakes the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
sleepBody(a, fromA);
sleepBody(b, other);
wakeBody(b, fromA);
const states = [isSleeping(a, fromA), isSleeping(b, other)];
assert.deepEqual(states, [true, false]);
console.log(states);
```
**Out[5]=**
```text
[true,false]
```

## See Also

See [`sleepBody`](../world/sleepBody.md), [`isSleeping`](isSleeping.md), and [`setBodySolverOptions`](../world/setBodySolverOptions.md) for `canSleep`.

[`sleepBody`](../world/sleepBody.md) · [`isSleeping`](isSleeping.md) · [`setBodySolverOptions`](../world/setBodySolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/sleep.ts#L171`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/sleep.ts#L171)

<!-- END GENERATED -->
