[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / recordStep

# recordStep

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/diagnostics.ts#L80)

**Usage**

```ts
recordStep(world, recording, dt, advance?)
```

`recordStep(world, recording, dt, advance?)` validates that `world` can append to `recording`, advances `world` by `dt` seconds via `advance` (defaulting to `step`), and appends the resulting snapshot via `recordFrame`.

## Import

```ts
import { recordStep } from '@danielsimonjr/physjs';
```

## Details

- Checks recording compatibility (`dims`, `integrator`, and monotonic `time`/`steps`) before invoking `advance`, so an incompatible or rewound world throws `RangeError` without stepping `world`.
- `dt` is the time step in seconds passed to `advance(world, dt)`. `advance` defaults to PhysJS's `step` function and can be replaced with any compatible stepper such as `createWasmStepper()` or a wrapper passing `StepHooks`.
- After `advance` completes, calls `recordFrame(world, recording)` and returns the newly appended `RecordedFrame`.

### TypeScript signatures

```ts
function recordStep(world: World, recording: WorldRecording, dt: number, advance?: (world: World, dt: number) => void): RecordedFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createRecording, createWorld, getPosition, recordStep, seekFrame, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance a falling body by 3 steps of `0.05` s each and verify the recorded frame times and step counts.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 10] });
const rec = createRecording(world);
for (let i = 0; i < 3; i++) recordStep(world, rec, 0.05);
const last = rec.frames.at(-1);
const y = getPosition(world, body)[1];
assert.equal(rec.frames.length, 4);
assert.equal(last.index, 3);
assert.equal(last.steps, 3);
assert.ok(Math.abs(last.time - 0.15) < 1e-12);
assert.ok(y < 10);
console.log(last.index, last.steps, last.time.toFixed(2));
```
**Out[1]=**
```text
3 3 0.15
```

### Scope

Supply a custom `advance` callback (for example splitting into two half-steps per recorded frame).

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const rec = createRecording(world);
const frame = recordStep(world, rec, 0.04, (w, dt) => {
  step(w, dt / 2);
  step(w, dt / 2);
});
assert.equal(frame.index, 1);
assert.equal(frame.steps, 2);
assert.ok(Math.abs(frame.time - 0.04) < 1e-12);
console.log(frame.index, frame.steps, frame.time);
```
**Out[2]=**
```text
1 2 0.04
```

### Properties and Relations

Pre-step validation prevents `advance` from running when the recording was rewound.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world);
recordStep(world, rec, 0.02);
seekFrame(world, rec, 0);
let called = 0;
let err = '';
try {
  recordStep(world, rec, 0.02, (w, dt) => { called++; step(w, dt); });
} catch (e) {
  err = e.name + ': ' + e.message;
}
assert.equal(called, 0);
assert.equal(world.steps, 0);
assert.equal(err, 'RangeError: cannot append after rewind; start a new recording');
console.log(called, world.steps, err);
```
**Out[3]=**
```text
0 0 RangeError: cannot append after rewind; start a new recording
```

### Possible Issues

Passing a world with mismatched `dims` or `integrator` throws `RangeError: incompatible recording` before advancing.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2 });
const w3 = createWorld({ dims: 3 });
const rec = createRecording(w2);
let err = '';
try { recordStep(w3, rec, 0.01); } catch (e) { err = e.name + ': ' + e.message; }
assert.equal(w3.steps, 0);
assert.equal(err, 'RangeError: incompatible recording');
console.log(w3.steps, err);
```
**Out[4]=**
```text
0 RangeError: incompatible recording
```

## See Also

See [`createRecording`](createRecording.md), [`recordFrame`](recordFrame.md), [`seekFrame`](seekFrame.md), [`step`](../world/step.md), and [`createWasmStepper`](../webassembly/createWasmStepper.md).

[`createRecording`](createRecording.md) · [`recordFrame`](recordFrame.md) · [`seekFrame`](seekFrame.md) · [`step`](../world/step.md) · [`createWasmStepper`](../webassembly/createWasmStepper.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/diagnostics.ts#L80)

<!-- END GENERATED -->
