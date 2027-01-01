[PhysJS Reference](../../index.md) / [World](index.md) / stepContinuous

# stepContinuous

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/continuous.ts:893`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/continuous.ts#L893)

**Usage**

```ts
stepContinuous(world, dt, options)
```

Advance a rigid world with continuous collision detection and return the number of accepted substeps.

## Import

```ts
import { stepContinuous } from '@danielsimonjr/physjs';
```

## Details

- The return value counts accepted substeps. Each accepted substep increments `world.steps` with the default stepper.
- With the default mode, the stepper can shorten a trial interval when its sweep finds an earlier impact.
- Set `onlyEnabled` to limit sweep candidates to pairs that involve a CCD-enabled body.

### TypeScript signatures

```ts
function stepContinuous(world: World, dt: number, options?: ContinuousOptions): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepContinuous, addBody, createWorld, getPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance an empty world for one interval.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const accepted = stepContinuous(world, 0.25);
assert.equal(accepted, 1);
assert.equal(world.time, 0.25);
console.log(accepted, world.time);
```
**Out[1]=**
```text
1 0.25
```

### Scope

Request four substeps for an interval with no impacts.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const accepted = stepContinuous(world, 0.25, { substeps: 4 });
assert.equal(accepted, 4);
assert.equal(world.steps, 4);
assert.equal(world.time, 0.25);
console.log(accepted, world.steps, world.time);
```
**Out[2]=**
```text
4 4 0.25
```

### Properties and Relations

With no impact, compare constant-velocity motion with a discrete step on a copy.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', linearVelocity: [2, 0] });
const comparison = structuredClone(world);
stepContinuous(world, 0.25);
step(comparison, 0.25);
const position = getPosition(world, body);
assert.deepEqual(position, [0.5, 0]);
assert.deepEqual(position, getPosition(comparison, body));
console.log(JSON.stringify(position));
```
**Out[3]=**
```text
[0.5,0]
```

### Possible Issues

Reject a negative interval before advancing the clock.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
assert.throws(() => stepContinuous(world, -0.25), RangeError);
assert.equal(world.time, 0);
console.log(world.time);
```
**Out[4]=**
```text
0
```

## See Also

[`step`](step.md) · [`setBodySolverOptions`](setBodySolverOptions.md) · [`createWorld`](createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/continuous.ts#L893`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/continuous.ts#L893)

<!-- END GENERATED -->
