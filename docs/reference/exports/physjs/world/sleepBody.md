[PhysJS Reference](../../index.md) / [World](index.md) / sleepBody

# sleepBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:152`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L152)

**Usage**

```ts
sleepBody(world, body)
```

`sleepBody(world, body)` puts a dynamic body to sleep. The step then skips the body until it wakes.

## Import

```ts
import { sleepBody } from '@danielsimonjr/physjs';
```

## Details

- The call sets both velocities and the waiting one-step force and torque to zero.
- A `sleep` event is queued.
- A sleeping body still has contacts and is found by queries.
- The body wakes when a setter, a load or an impulse changes it, or when a moving body touches it.
- The call does nothing on a body that is not dynamic, and on a body that is already asleep.
- A persistent load stays. It acts after the body wakes.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function sleepBody(world: World, body: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, drainEvents, getLinearVelocity, getPosition, isSleeping, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A sleeping body stops. The speed is 0 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0] });
sleepBody(world, body);
const result = { asleep: isSleeping(world, body), v: getLinearVelocity(world, body)[0] };
assert.deepEqual(result, { asleep: true, v: 0 });
console.log(result);
```
**Out[1]=**
```text
{"asleep":true,"v":0}
```

### Scope

Gravity does not move a sleeping body. The height stays 5 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 5] });
sleepBody(world, body);
step(world, 1);
const y = getPosition(world, body)[1];
assert.equal(y, 5);
console.log(y);
```
**Out[2]=**
```text
5
```

### Properties and Relations

The call queues 1 `sleep` event, and a second call queues no more.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
sleepBody(world, body);
const count = drainEvents(world).filter((e) => e.type === 'sleep').length;
assert.equal(count, 1);
console.log(count);
```
**Out[3]=**
```text
1
```

### Possible Issues

A kinematic body does not sleep. The call has no effect, and the body moves on at 1 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
sleepBody(world, lift);
const result = { asleep: isSleeping(world, lift), v: getLinearVelocity(world, lift)[0] };
assert.deepEqual(result, { asleep: false, v: 1 });
console.log(result);
```
**Out[4]=**
```text
{"asleep":false,"v":1}
```

A handle carries no world identity. The handle from world `a` puts the unrelated first body of world `b` to sleep.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
sleepBody(b, fromA);
const states = [isSleeping(a, fromA), isSleeping(b, other)];
assert.deepEqual(states, [false, true]);
console.log(states);
```
**Out[5]=**
```text
[false,true]
```

## See Also

See [`wakeBody`](../dynamics/wakeBody.md), [`isSleeping`](../dynamics/isSleeping.md), [`setBodySolverOptions`](setBodySolverOptions.md) for the sleep limits, and [`setBodyEnabled`](setBodyEnabled.md) to pause a body.

[`wakeBody`](../dynamics/wakeBody.md) · [`isSleeping`](../dynamics/isSleeping.md) · [`setBodySolverOptions`](setBodySolverOptions.md) · [`setBodyEnabled`](setBodyEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L152`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L152)

<!-- END GENERATED -->
