[PhysJS Reference](../../index.md) / [World](index.md) / stepWithReports

# stepWithReports

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/observations.ts#L42)

**Usage**

```ts
stepWithReports(world, dt, advance, hooks)
```

Advance the rigid world and collect body moves, newly queued events and solved contacts.

## Import

```ts
import { stepWithReports } from '@danielsimonjr/physjs';
```

## Details

- Use the default synchronous `step` or pass an asynchronous stepper and await the result.
- The report copies the new events and post-solve contact results. The new events remain in the world's event queue.
- The move list omits static bodies, disabled bodies and bodies that were already asleep.

### TypeScript signatures

```ts
function stepWithReports(world: World, dt: number, advance: AsyncStep, hooks?: StepHooks): Promise<RigidStepReport>
function stepWithReports(world: World, dt: number, advance?: typeof step, hooks?: StepHooks): RigidStepReport
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepWithReports, addBody, createWorld, getPosition, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a moving body's final position from the report.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', linearVelocity: [2, 0] });
const report = stepWithReports(world, 0.25);
assert.equal(report.moves.length, 1);
assert.equal(report.moves[0].body, body);
assert.deepEqual(report.moves[0].position, [0.5, 0]);
console.log(JSON.stringify(report.moves[0].position));
```
**Out[1]=**
```text
[0.5,0]
```

### Scope

Await the same report shape from an asynchronous step callback.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const report = await stepWithReports(world, 0.25, async (w, dt, hooks) => {
  step(w, dt, hooks);
});
assert.equal(world.time, 0.25);
assert.deepEqual(report, { moves: [], events: [], contacts: [] });
console.log(world.time, report.events.length);
```
**Out[2]=**
```text
0.25 0
```

### Properties and Relations

A recorded pose stays unchanged when the body moves again.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', linearVelocity: [2, 0] });
const report = stepWithReports(world, 0.25);
setPosition(world, body, [4, 0]);
assert.deepEqual(report.moves[0].position, [0.5, 0]);
assert.deepEqual(getPosition(world, body), [4, 0]);
console.log(JSON.stringify(report.moves[0].position));
```
**Out[3]=**
```text
[0.5,0]
```

### Possible Issues

Do not use the move list as a list of all bodies. Static bodies are omitted.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'static' });
const report = stepWithReports(world, 0.25);
assert.equal(report.moves.length, 0);
console.log(report.moves.length);
```
**Out[4]=**
```text
0
```

## See Also

[`step`](step.md) · [`drainEvents`](drainEvents.md) · [`createParallelStepper`](createParallelStepper.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/world/observations.ts#L42)

<!-- END GENERATED -->
