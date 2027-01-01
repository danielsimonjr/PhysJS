[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / recordFrame

# recordFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:69`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/diagnostics.ts#L69)

**Usage**

```ts
recordFrame(world, recording)
```

`recordFrame(world, recording)` appends an exact binary snapshot of `world` (including handles, solver caches, events, and queued loads) to `recording`, evicting the oldest frame when `capacity` is exceeded, and returns the new `RecordedFrame`.

## Import

```ts
import { recordFrame } from '@danielsimonjr/physjs';
```

## Details

- `world.dims` and `world.integrator` must match `recording.dims` and `recording.integrator`; otherwise `RangeError: incompatible recording` is thrown.
- Time and step counters must be monotonically non-decreasing relative to the newest retained frame: if `world.time < last.time || world.steps < last.steps` (for example after rewinding with `seekFrame` or `seekTime`), `RangeError: cannot append after rewind; start a new recording` is thrown.
- The appended frame receives `index = (last?.index ?? -1) + 1`, `time = world.time` (s), `steps = world.steps`, and `state = snapshot(world)`.
- If `recording.frames.length > recording.capacity`, the oldest frame is removed with `frames.shift()`, preserving original `index` values on all retained frames.

### TypeScript signatures

```ts
function recordFrame(world: World, recording: WorldRecording): RecordedFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createRecording, createWorld, recordFrame, seekFrame, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a world manually and capture a frame with `recordFrame`, verifying its incremented `index`, `time`, and `steps`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
addBody(world, { type: 'dynamic', mass: 1, position: [0, 5] });
const rec = createRecording(world);
step(world, 0.02);
const frame = recordFrame(world, rec);
assert.equal(frame.index, 1);
assert.equal(frame.steps, 1);
assert.ok(Math.abs(frame.time - 0.02) < 1e-12);
assert.equal(rec.frames.length, 2);
console.log(frame.index, frame.steps, frame.time);
```
**Out[1]=**
```text
1 1 0.02
```

### Scope

Multiple `recordFrame` calls at the same simulation time are permitted and evict old frames past `capacity`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world, 2);
const f1 = recordFrame(world, rec);
const f2 = recordFrame(world, rec);
assert.equal(f1.index, 1);
assert.equal(f2.index, 2);
assert.equal(rec.frames.length, 2);
assert.deepEqual(rec.frames.map((f) => f.index), [1, 2]);
console.log(rec.frames.map((f) => f.index));
```
**Out[2]=**
```text
[1,2]
```

### Properties and Relations

Each `RecordedFrame.state` is an independent `ArrayBuffer` snapshot of `world` at capture time.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 1] });
const rec = createRecording(world);
step(world, 0.1);
const f1 = recordFrame(world, rec);
assert.notEqual(f1.state, rec.frames[0].state);
assert.ok(f1.state.byteLength > 0);
assert.ok(rec.frames[0].time < f1.time);
assert.equal(f1.index, 1);
assert.ok(Math.abs(f1.time - 0.1) < 1e-12);
console.log(f1.state !== rec.frames[0].state, f1.index, f1.time);
```
**Out[3]=**
```text
true 1 0.1
```

### Possible Issues

Appending after rewinding or with a mismatched world throws `RangeError`.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, -10] });
const w3 = createWorld({ dims: 3, gravity: [0, -10, 0] });
const rec = createRecording(w2);
step(w2, 0.05);
recordFrame(w2, rec);
seekFrame(w2, rec, 0);
const errOf = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf(() => recordFrame(w2, rec));
const e2 = errOf(() => recordFrame(w3, rec));
assert.equal(e1, 'RangeError: cannot append after rewind; start a new recording');
assert.equal(e2, 'RangeError: incompatible recording');
console.log(e1, '|', e2);
```
**Out[4]=**
```text
RangeError: cannot append after rewind; start a new recording | RangeError: incompatible recording
```

## See Also

See [`createRecording`](createRecording.md) to initialize a recording, [`recordStep`](recordStep.md) to advance and record in one call, [`seekFrame`](seekFrame.md) to restore a frame, and [`snapshot`](../world/snapshot.md).

[`createRecording`](createRecording.md) · [`recordStep`](recordStep.md) · [`seekFrame`](seekFrame.md) · [`snapshot`](../world/snapshot.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L69`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/diagnostics.ts#L69)

<!-- END GENERATED -->
