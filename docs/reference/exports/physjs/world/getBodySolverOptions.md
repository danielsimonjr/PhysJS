[PhysJS Reference](../../index.md) / [World](index.md) / getBodySolverOptions

# getBodySolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/body-solver.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/body-solver.ts#L35)

**Usage**

```ts
getBodySolverOptions(world, body)
```

`getBodySolverOptions(world, body)` returns a copy of the solver options of a body, with the defaults for the options that were not set.

## Import

```ts
import { getBodySolverOptions } from '@danielsimonjr/physjs';
```

## Details

- The result has all ten options: `dominanceGroup`, `dominanceMotion`, `additionalPgsIterations`, `additionalSolverIterations`, `ccdEnabled`, `softCcdPrediction`, `canSleep`, `sleepLinearSpeed`, `sleepAngularSpeed` and `sleepTime`.
- The defaults are group 0, `"moving"`, no additional iterations, no continuous detection, a prediction of 0 m, and sleep allowed.
- The three sleep limits come from the world options when the body has no own values: 0.05 m/s, 0.05 rad/s and 0.5 s by default.
- The function accepts each body type. Only a dynamic body can have own values.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodySolverOptions(world: World, body: BodyHandle): Required<BodySolverOptions>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getBodySolverOptions, setBodySolverOptions } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the default sleep limits.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const { canSleep, sleepLinearSpeed, sleepTime } = getBodySolverOptions(world, body);
assert.deepEqual([canSleep, sleepLinearSpeed, sleepTime], [true, 0.05, 0.5]);
console.log(canSleep, sleepLinearSpeed, sleepTime);
```
**Out[1]=**
```text
true 0.05 0.5
```

### Scope

The sleep time follows the option of the world: 2 s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, solver: { sleepTime: 2 } });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const { sleepTime } = getBodySolverOptions(world, body);
assert.equal(sleepTime, 2);
console.log(sleepTime);
```
**Out[2]=**
```text
2
```

### Properties and Relations

The result shows a value from `setBodySolverOptions` and the defaults for the rest.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { dominanceGroup: 3 });
const { dominanceGroup, ccdEnabled } = getBodySolverOptions(world, body);
assert.deepEqual([dominanceGroup, ccdEnabled], [3, false]);
console.log(dominanceGroup, ccdEnabled);
```
**Out[3]=**
```text
3 false
```

### Possible Issues

The result is a copy. A write to it does not change the body, and the group stays 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
getBodySolverOptions(world, body).dominanceGroup = 9;
const { dominanceGroup } = getBodySolverOptions(world, body);
assert.equal(dominanceGroup, 0);
console.log(dominanceGroup);
```
**Out[4]=**
```text
0
```

A handle carries no world identity. The handle from world `a` reads group 5 of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setBodySolverOptions(b, other, { dominanceGroup: 5 });
const { dominanceGroup } = getBodySolverOptions(b, fromA);
assert.equal(dominanceGroup, 5);
console.log(dominanceGroup);
```
**Out[5]=**
```text
5
```

## See Also

See [`setBodySolverOptions`](setBodySolverOptions.md) to change the options, [`createWorld`](createWorld.md) for the world options, and [`isSleeping`](../dynamics/isSleeping.md).

[`setBodySolverOptions`](setBodySolverOptions.md) · [`createWorld`](createWorld.md) · [`isSleeping`](../dynamics/isSleeping.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/body-solver.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/body-solver.ts#L35)

<!-- END GENERATED -->
