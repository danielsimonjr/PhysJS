[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / createRecording

# createRecording

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L47)

**Usage**

```ts
createRecording(world, capacity?)
```

`createRecording(world, capacity?)` creates a bounded `WorldRecording` timeline initialized with the current state of `world` as frame `0`.

## Import

```ts
import { createRecording } from '@danielsimonjr/physjs';
```

## Details

- `capacity` defaults to `600` frames and must be a positive safe integer (`Number.isSafeInteger(capacity) && capacity > 0`); otherwise `RangeError: capacity must be a positive safe integer` is thrown.
- The returned `WorldRecording` records `{ dims: world.dims, integrator: world.integrator, capacity, frames }` where `frames` starts with a single `RecordedFrame` (`{ index: 0, time: world.time, steps: world.steps, state }`) captured via `recordFrame` (`snapshot(world)`).
- Subsequent `recordFrame` / `recordStep` calls append frames and evict the oldest frame once `frames.length > capacity`, while remaining frames keep their original monotonic `index` values.
- Treat `frame.state` (`ArrayBuffer`) as read-only and only restore trusted local recordings via `seekFrame`, `seekTime`, or `replay`.

### TypeScript signatures

```ts
function createRecording(world: World, capacity?: number): WorldRecording
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createRecording, createWorld, recordStep } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a recording with default capacity (`600`) and inspect initial frame `0`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const rec = createRecording(world);
assert.equal(rec.dims, 3);
assert.equal(rec.integrator, world.integrator);
assert.equal(rec.capacity, 600);
assert.equal(rec.frames.length, 1);
assert.equal(rec.frames[0].index, 0);
assert.equal(rec.frames[0].time, 0);
assert.equal(rec.frames[0].steps, 0);
assert.ok(rec.frames[0].state instanceof ArrayBuffer);
console.log(rec.capacity, rec.frames.length, rec.frames[0].index);
```
**Out[1]=**
```text
600 1 0
```

### Scope

A small `capacity` bounds retained history while preserving original frame indices after eviction.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const rec = createRecording(world, 2);
recordStep(world, rec, 0.01);
recordStep(world, rec, 0.01);
assert.equal(rec.frames.length, 2);
assert.deepEqual(rec.frames.map((f) => f.index), [1, 2]);
console.log(rec.frames.map((f) => f.index));
```
**Out[2]=**
```text
[1,2]
```

### Properties and Relations

Starting a recording on an already-stepped world captures its current `time` and `steps` at frame index `0`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const first = createRecording(world, 5);
recordStep(world, first, 0.05);
const second = createRecording(world, 5);
assert.equal(second.frames[0].index, 0);
assert.equal(second.frames[0].steps, 1);
assert.ok(Math.abs(second.frames[0].time - 0.05) < 1e-12);
console.log(second.frames[0].index, second.frames[0].steps, second.frames[0].time);
```
**Out[3]=**
```text
0 1 0.05
```

### Possible Issues

Zero, negative, non-integer, or non-finite capacities throw `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const errOf = (c) => { try { createRecording(world, c); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf(0);
const e2 = errOf(-3);
const e3 = errOf(1.5);
assert.equal(errOf(Infinity), 'RangeError: capacity must be a positive safe integer');
assert.equal(e1, 'RangeError: capacity must be a positive safe integer');
assert.equal(e2, 'RangeError: capacity must be a positive safe integer');
assert.equal(e3, 'RangeError: capacity must be a positive safe integer');
console.log(e1);
```
**Out[4]=**
```text
RangeError: capacity must be a positive safe integer
```

## See Also

See [`recordFrame`](recordFrame.md) and [`recordStep`](recordStep.md) to append frames, [`seekFrame`](seekFrame.md), [`seekTime`](seekTime.md), and [`replay`](replay.md) to restore recorded states, and [`WorldRecording`](WorldRecording.md).

[`recordFrame`](recordFrame.md) · [`recordStep`](recordStep.md) · [`seekFrame`](seekFrame.md) · [`seekTime`](seekTime.md) · [`replay`](replay.md) · [`WorldRecording`](WorldRecording.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L47)

<!-- END GENERATED -->
