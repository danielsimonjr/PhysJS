[PhysJS Reference](../../index.md) / [World](index.md) / setBodySolverOptions

# setBodySolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/body-solver.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/body-solver.ts#L41)

**Usage**

```ts
setBodySolverOptions(world, body, options)
```

`setBodySolverOptions(world, body, options)` merges per-body solver overrides for a dynamic body on top of the world solver settings: omitted fields keep their current values, read-back is `getBodySolverOptions`, and a call whose merged values change nothing is a complete no-op.

## Import

```ts
import { setBodySolverOptions } from '@danielsimonjr/physjs';
```

## Details

- The overrides live on `world.solver.bodyOptions`, keyed by body handle, and cover contact response, dominance, solver work, selective CCD and sleep: `dominanceGroup` (integer in [-127, 127]; higher groups impose one-way contact on lower groups), `dominanceMotion` (`'moving'` or `'stationary'`; a stationary dominant body is seen as immovable by lower groups even while it moves), `additionalPgsIterations` (extra projected Gauss-Seidel sweeps; the highest request in a connected island wins, so one body raises the whole island), `additionalSolverIterations` (the island integrates in `1 + max` substeps; each connected island keeps its own rate), `ccdEnabled` (include the body in the selective time-of-impact sweeps of `stepContinuous`, selected whenever either partner enables it), `softCcdPrediction` (speculative contact range in metres added to the contact skin), `canSleep`, and per-body sleep thresholds `sleepLinearSpeed` (m/s), `sleepAngularSpeed` (rad/s) and `sleepTime` (s) that replace the world values.
- Validation runs on the merged record with the provided fields on top of the previous values. A non-object `options` throws `TypeError`; an unknown field throws `TypeError` naming the field and all ten known fields; `canSleep` and `ccdEnabled` must be booleans (`TypeError`); `dominanceGroup` must be an integer in [-127, 127], `dominanceMotion` must be `'moving'` or `'stationary'`, `softCcdPrediction` and the three sleep thresholds must be finite and nonnegative, and the two iteration counts must be nonnegative safe integers whose sums with the world settings stay safe (`RangeError`). All checks run before any mutation, so a rejected call leaves the world untouched: no impulse loss, no wake, no override change.
- Only dynamic bodies accept options. Any other body type throws `RangeError: expected dynamic body`; a stale or foreign handle throws `RangeError: body handle N is stale or not from this world` before the type check.
- A call whose merged values all equal the previous values returns without waking the body or touching the store. A call whose merged values all equal the world baseline deletes the stored override, so the body follows pure world settings again.
- An accepted (non-no-op) call always wakes the body: the sleep timer restarts and an asleep body wakes (a `wake` event is emitted). If `dominanceGroup`, `dominanceMotion`, `additionalSolverIterations` or `softCcdPrediction` changed, the body's cached contact impulses are also discarded (`world.solver.cache`) so constraints retune; changing `additionalPgsIterations` or a sleep threshold alone does not clear them.
- `canSleep: false` blocks automatic sleep for the body even when the world permits it: its sleep timer stays at zero. Lowered `sleepTime` makes it fall asleep sooner; raised thresholds keep it awake longer.
- The call returns `void`. Read back the full effective record with `getBodySolverOptions`, which fills every field with world defaults where no override is stored.
- Per-body settings survive snapshot, restore and checkpoint (scenario solver overrides merge through the same path). `removeBody` discards them with the handle; moving the body to a non-dynamic type and back resets every field to the defaults.

### TypeScript signatures

```ts
function setBodySolverOptions(world: World, body: BodyHandle, options: BodySolverOptions): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getBodySolverOptions, isSleeping, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set two options on a body and read back the full merged record.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { dominanceGroup: 3, canSleep: false });
console.log(JSON.stringify(getBodySolverOptions(world, body)));
```
**Out[1]=**
```text
{"dominanceGroup":3,"dominanceMotion":"moving","additionalPgsIterations":0,"additionalSolverIterations":0,"ccdEnabled":false,"softCcdPrediction":0,"canSleep":false,"sleepLinearSpeed":0.05,"sleepAngularSpeed":0.05,"sleepTime":0.5}
```

Per-body sleep thresholds: a resting body with the default sleepTime 0.5 s sleeps in one 0.5 s step, a body raised to sleepTime 2 s stays awake.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const slow = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0] });
const patient = addBody(world, { type: 'dynamic', mass: 1, position: [10, 0] });
addCollider(world, slow, { density: 1, shape: { type: 'circle', radius: 0.5 } });
addCollider(world, patient, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setBodySolverOptions(world, patient, { sleepTime: 2 });
step(world, 0.5);
console.log(JSON.stringify([isSleeping(world, slow), isSleeping(world, patient)]));
```
**Out[2]=**
```text
[true,false]
```

### Scope

Overrides are per body: one accepted call stores exactly one entry and leaves the other body at the defaults.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, a, { additionalPgsIterations: 4 });
console.log(JSON.stringify([getBodySolverOptions(world, b).additionalPgsIterations, getBodySolverOptions(world, a).additionalPgsIterations]));
console.log(world.solver.bodyOptions && world.solver.bodyOptions.size);
```
**Out[3]=**
```text
[0,4]
1
```

Dynamic bodies only; a static body is rejected by type.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
try {
  setBodySolverOptions(world, wall, { dominanceGroup: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
RangeError: expected dynamic body
```

### Properties and Relations

Omitted fields keep their current values: the second call leaves ccdEnabled and dominanceMotion intact.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { dominanceGroup: 7, ccdEnabled: true });
setBodySolverOptions(world, body, { dominanceGroup: 11 });
const options = getBodySolverOptions(world, body);
console.log(JSON.stringify([options.dominanceGroup, options.ccdEnabled, options.dominanceMotion]));
```
**Out[5]=**
```text
[11,true,"moving"]
```

An identical call is a no-op and leaves a sleeping body asleep; a changed call wakes it.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setBodySolverOptions(world, body, { dominanceGroup: 5 });
sleepBody(world, body);
setBodySolverOptions(world, body, { dominanceGroup: 5 });
console.log(isSleeping(world, body));
setBodySolverOptions(world, body, { dominanceMotion: 'stationary' });
console.log(isSleeping(world, body));
```
**Out[6]=**
```text
true
false
```

A call that changes dominance, substeps or prediction discards the body's cached contact impulses so constraints retune from scratch.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [-0.5, 0], linearVelocity: [3, 0] });
addCollider(world, a, { density: 1, contributesMass: false, shape: { type: 'circle', radius: 0.5 } });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [0.5, 0], linearVelocity: [-1, 0] });
addCollider(world, b, { density: 1, contributesMass: false, shape: { type: 'circle', radius: 0.5 } });
step(world, 1 / 60);
console.log(world.solver.cache.size);
setBodySolverOptions(world, a, { dominanceGroup: 7 });
console.log(world.solver.cache.size);
```
**Out[7]=**
```text
1
0
```

Returning every field to the world baseline deletes the stored override instead of keeping an identity entry.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { additionalSolverIterations: 2 });
console.log(world.solver.bodyOptions.size);
setBodySolverOptions(world, body, { additionalSolverIterations: 0 });
console.log(world.solver.bodyOptions.size);
```
**Out[8]=**
```text
1
0
```

### Possible Issues

Range and shape errors name the offending field; unknown fields list all ten known names.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  setBodySolverOptions(world, body, { dominanceGroup: 128 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  setBodySolverOptions(world, body, { sleepTime: -1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  setBodySolverOptions(world, body, { notAField: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: dominanceGroup must be an integer in [-127, 127]
RangeError: expected nonnegative sleepTime
TypeError: body solver options has no field "notAField"; known fields: dominanceGroup, dominanceMotion, additionalPgsIterations, additionalSolverIterations, ccdEnabled, softCcdPrediction, canSleep, sleepLinearSpeed, sleepAngularSpeed, sleepTime
```

A rejected call is a complete no-op: the body stays asleep and its earlier settings survive.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setBodySolverOptions(world, body, { softCcdPrediction: 0.75 });
sleepBody(world, body);
try {
  setBodySolverOptions(world, body, { ccdEnabled: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(isSleeping(world, body));
const options = getBodySolverOptions(world, body);
console.log(JSON.stringify([options.ccdEnabled, options.softCcdPrediction]));
```
**Out[10]=**
```text
TypeError: expected a boolean ccdEnabled
true
[false,0.75]
```

## See Also

See [`getBodySolverOptions`](getBodySolverOptions.md) for the read, [`wakeBody`](wakeBody.md) and [`isSleeping`](isSleeping.md) for the wake side effect, and [`addBody`](addBody.md) and [`addCollider`](addCollider.md) for the bodies and colliders the settings apply to.

[`getBodySolverOptions`](getBodySolverOptions.md) · [`wakeBody`](../dynamics/wakeBody.md) · [`isSleeping`](../dynamics/isSleeping.md) · [`addBody`](addBody.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/body-solver.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/body-solver.ts#L41)

<!-- END GENERATED -->
