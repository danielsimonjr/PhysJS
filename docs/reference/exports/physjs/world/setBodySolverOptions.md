[PhysJS Reference](../../index.md) / [World](index.md) / setBodySolverOptions

# setBodySolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/body-solver.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/body-solver.ts#L41)

**Usage**

```ts
setBodySolverOptions(world, body, options)
```

`setBodySolverOptions(world, body, options)` changes solver options of a dynamic body. An option that you omit keeps its value.

## Import

```ts
import { setBodySolverOptions } from '@danielsimonjr/physjs';
```

## Details

- `dominanceGroup` is an integer from -127 to 127. In a contact of two bodies with different groups, the body with the higher group acts as if it has infinite mass. `dominanceMotion: "stationary"` makes it also act as if it is at rest.
- `additionalPgsIterations` adds solver sweeps for the island of the body. `additionalSolverIterations` adds substeps for it. The highest value in the island is used.
- `ccdEnabled` selects the body for the time-of-impact sweeps of `stepContinuous` when its `onlyEnabled` option is on. Without that option, `stepContinuous` sweeps all pairs. `softCcdPrediction` is a contact range in metres. It replaces the contact margin of the world (0.02 m by default) when it is larger, and it does not apply to sensors.
- `canSleep: false` keeps the body awake. `sleepLinearSpeed` (m/s), `sleepAngularSpeed` (rad/s) and `sleepTime` (s) set its own sleep limits.
- The body wakes when a value changes. A call that changes nothing has no effect.
- `setBodyType` removes the options.
- A value outside its range throws a `RangeError`. A `canSleep` or `ccdEnabled` that is not a boolean, or an unknown option, throws a `TypeError`. A body that is not dynamic throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setBodySolverOptions(world: World, body: BodyHandle, options: BodySolverOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodySolverOptions, getLinearVelocity, isSleeping, setBodySolverOptions, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Keep a body awake. After 1 s at rest it is not asleep.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { canSleep: false });
for (let i = 0; i < 10; i++) step(world, 0.1);
const asleep = isSleeping(world, body);
assert.equal(asleep, false);
assert.equal(world.steps, 10);
console.log(asleep);
```
**Out[1]=**
```text
false
```

### Scope

A ball in group 1 pushes an equal ball in group 0 and keeps its speed of 1 m/s. Both then move at 1 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const pusher = addBody(world, { type: 'dynamic', linearVelocity: [1, 0] });
const target = addBody(world, { type: 'dynamic', position: [1.1, 0] });
addCollider(world, pusher, { shape, density: 1 });
addCollider(world, target, { shape, density: 1 });
setBodySolverOptions(world, pusher, { dominanceGroup: 1 });
for (let i = 0; i < 60; i++) step(world, 1 / 60);
const v = [getLinearVelocity(world, pusher)[0], getLinearVelocity(world, target)[0]];
assert.ok(v.every((x) => Math.abs(x - 1) < 1e-6));
console.log(v.map((x) => x.toFixed(4)));
```
**Out[2]=**
```text
["1.0000","1.0000"]
```

### Properties and Relations

The call is a patch. The second call keeps the group 2.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { dominanceGroup: 2 });
setBodySolverOptions(world, body, { canSleep: false });
const { dominanceGroup, canSleep } = getBodySolverOptions(world, body);
assert.deepEqual([dominanceGroup, canSleep], [2, false]);
console.log(dominanceGroup, canSleep);
```
**Out[3]=**
```text
2 false
```

### Possible Issues

A group outside -127 to 127 throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
let message = '';
try {
  setBodySolverOptions(world, body, { dominanceGroup: 200 });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: dominanceGroup must be an integer in [-127, 127]');
console.log(message);
```
**Out[4]=**
```text
RangeError: dominanceGroup must be an integer in [-127, 127]
```

A handle carries no world identity. The handle from world `a` changes the unrelated first body of world `b` to group 4.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setBodySolverOptions(b, fromA, { dominanceGroup: 4 });
const groups = [getBodySolverOptions(a, fromA).dominanceGroup, getBodySolverOptions(b, other).dominanceGroup];
assert.deepEqual(groups, [0, 4]);
console.log(groups);
```
**Out[5]=**
```text
[0,4]
```

## See Also

See [`getBodySolverOptions`](getBodySolverOptions.md), [`stepContinuous`](stepContinuous.md) for continuous detection, [`createWorld`](createWorld.md) for the world options, and [`sleepBody`](sleepBody.md).

[`getBodySolverOptions`](getBodySolverOptions.md) · [`stepContinuous`](stepContinuous.md) · [`createWorld`](createWorld.md) · [`sleepBody`](sleepBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/body-solver.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/body-solver.ts#L41)

<!-- END GENERATED -->
