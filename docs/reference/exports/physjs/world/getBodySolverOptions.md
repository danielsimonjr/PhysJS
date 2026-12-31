[PhysJS Reference](../../index.md) / [World](index.md) / getBodySolverOptions

# getBodySolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/body-solver.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/body-solver.ts#L35)

**Usage**

```ts
getBodySolverOptions(world, body)
```

`getBodySolverOptions(world, body)` returns the fully resolved per-body solver options for the body that `body` names as a fresh `Required<BodySolverOptions>` copy; a body without stored overrides reports group zero, `moving` motion, no extra sweeps, no CCD and the world's sleep thresholds.

## Import

```ts
import { getBodySolverOptions } from '@danielsimonjr/physjs';
```

## Details

- All ten options come back with defaults filled in: `dominanceGroup: 0`, `dominanceMotion: 'moving'`, `additionalPgsIterations: 0`, `additionalSolverIterations: 0`, `ccdEnabled: false`, `softCcdPrediction: 0` (m), `canSleep: true`, plus the per-body rest thresholds `sleepLinearSpeed` (m/s), `sleepAngularSpeed` (rad/s) and `sleepTime` (s).
- The sleep thresholds are read from the world's solver settings, so a world created with `solver: { sleepLinearSpeed: 0.2 }` reports `0.2` for its bodies (0.05 / 0.05 / 0.5 m/s, rad/s, s otherwise). Per-body overrides from `setBodySolverOptions`, stored in `world.solver.bodyOptions`, merge on top of that baseline.
- The return value is a new plain-object copy on every call. Mutating it changes nothing in the world: the write path is `setBodySolverOptions`, which also deletes the stored override again when every value is set back to the resolved baseline.
- Reading needs only a live handle and has no body-type restriction, so static and kinematic bodies can be read while `setBodySolverOptions` rejects them. The handle is checked first: a stale handle from a removed body, or a handle from a different world, throws `RangeError` before any other work.
- Related: `setBodySolverOptions` (write path), `isSleeping` (governed by the sleep thresholds), `step` (applies `additionalPgsIterations` and the island-wide iteration requests).

### TypeScript signatures

```ts
function getBodySolverOptions(world: World, body: BodyHandle): Required<BodySolverOptions>
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getBodySolverOptions, removeBody, setBodySolverOptions } from '@danielsimonjr/physjs';
```

### Basic Examples

A body without overrides reports the resolved defaults.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify(getBodySolverOptions(world, body)));
```
**Out[1]=**
```text
{"dominanceGroup":0,"dominanceMotion":"moving","additionalPgsIterations":0,"additionalSolverIterations":0,"ccdEnabled":false,"softCcdPrediction":0,"canSleep":true,"sleepLinearSpeed":0.05,"sleepAngularSpeed":0.05,"sleepTime":0.5}
```

Read back a body that has overrides: set values merge, unspecified fields keep their defaults.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { dominanceGroup: 3, additionalPgsIterations: 2 });
const options = getBodySolverOptions(world, body);
console.log(JSON.stringify({ group: options.dominanceGroup, extra: options.additionalPgsIterations, ccd: options.ccdEnabled, sleep: options.sleepTime }));
```
**Out[2]=**
```text
{"group":3,"extra":2,"ccd":false,"sleep":0.5}
```

### Scope

The sleep thresholds come from the world's solver settings, in m/s, rad/s and seconds.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { sleepLinearSpeed: 0.2 } });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const options = getBodySolverOptions(world, body);
console.log(JSON.stringify({ sleepLinearSpeed: options.sleepLinearSpeed, sleepAngularSpeed: options.sleepAngularSpeed, canSleep: options.canSleep }));
```
**Out[3]=**
```text
{"sleepLinearSpeed":0.2,"sleepAngularSpeed":0.05,"canSleep":true}
```

Reading a body has no type restriction, so static and kinematic bodies report their own resolved options too.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
const d = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([
  getBodySolverOptions(world, a).dominanceGroup,
  getBodySolverOptions(world, b).canSleep,
  getBodySolverOptions(world, d).dominanceMotion,
]));
```
**Out[4]=**
```text
[0,true,"moving"]
```

### Properties and Relations

Every call returns a fresh copy: mutating the copy or re-reading never leaks into the world, and `setBodySolverOptions` is the write path.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const a = getBodySolverOptions(world, body);
const b = getBodySolverOptions(world, body);
console.log(a !== b, JSON.stringify(a) === JSON.stringify(b));
setBodySolverOptions(world, body, { dominanceGroup: 9 });
console.log(getBodySolverOptions(world, body).dominanceGroup);
console.log(a.dominanceGroup);
```
**Out[5]=**
```text
true true
9
0
```

Setting every value back to the resolved baseline drops the stored override, and reads keep reporting resolved defaults.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { dominanceGroup: 9 });
console.log(world.solver.bodyOptions.size);
setBodySolverOptions(world, body, { dominanceGroup: 0 });
console.log(world.solver.bodyOptions.size);
console.log(getBodySolverOptions(world, body).dominanceGroup);
```
**Out[6]=**
```text
1
0
0
```

### Possible Issues

A handle from a different world and a stale handle from a removed body both throw before any other work.

**In[7]:=**
```ts
const first = createWorld({ dims: 2, gravity: [0, 0] });
const second = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(first, { type: 'dynamic', mass: 1 });
const attempt = (world, handle) => {
  try {
    getBodySolverOptions(world, handle);
    return 'ok';
  } catch (e) {
    return e.name;
  }
};
console.log(attempt(second, body));
removeBody(first, body);
console.log(attempt(first, body));
```
**Out[7]=**
```text
RangeError
RangeError
```

## See Also

See [`setBodySolverOptions`](setBodySolverOptions.md) for the write path and its validation rules, [`isSleeping`](isSleeping.md) for the sleep thresholds in action, and [`step`](step.md) for when the resolved sweeps and iteration requests run.

[`setBodySolverOptions`](setBodySolverOptions.md) · [`isSleeping`](../dynamics/isSleeping.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/body-solver.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/body-solver.ts#L35)

<!-- END GENERATED -->
