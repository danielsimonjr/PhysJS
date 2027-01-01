[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / seekTime

# seekTime

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/diagnostics.ts#L106)

**Usage**

```ts
seekTime(world, recording, time)
```

`seekTime(world, recording, time)` binary-searches the retained frames of `recording` for the most recent sample with `frame.time <= time` (in seconds), restores `world` to that frame via `seekFrame`, and returns it.

## Import

```ts
import { seekTime } from '@danielsimonjr/physjs';
```

## Details

- `time` must be a finite number in `[frames[0].time, frames.at(-1).time]` (seconds); otherwise `RangeError: time outside retained history` is thrown without modifying `world`.
- Uses binary search over the monotonically non-decreasing `frame.time` values to select the largest index `lo` with `frames[lo].time <= time` (so if multiple frames share the exact same timestamp, the latest one at or before `time` is chosen).
- Restores `world` in place by delegating to `seekFrame(world, recording, frames[lo].index)`. Only use trusted recordings.

### TypeScript signatures

```ts
function seekTime(world: World, recording: WorldRecording, time: number): RecordedFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createRecording, createWorld, recordFrame, recordStep, seekTime } from '@danielsimonjr/physjs';
```

### Basic Examples

Seek to an intermediate timestamp (`0.075` s) between frames at `0.05` s and `0.10` s and confirm frame `1` (`0.05` s) is restored.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const rec = createRecording(world);
recordStep(world, rec, 0.05);
recordStep(world, rec, 0.05);
const frame = seekTime(world, rec, 0.075);
assert.equal(frame.index, 1);
assert.ok(Math.abs(frame.time - 0.05) < 1e-12);
assert.equal(world.steps, 1);
console.log(frame.index, frame.time, world.steps);
```
**Out[1]=**
```text
1 0.05 1
```

### Scope

When multiple frames share the same timestamp, `seekTime` selects the latest frame with `frame.time <= time`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world);
recordStep(world, rec, 0.1);
recordFrame(world, rec);
recordStep(world, rec, 0.1);
const frame = seekTime(world, rec, 0.1);
assert.equal(frame.index, 2);
assert.ok(Math.abs(frame.time - 0.1) < 1e-12);
console.log(frame.index, frame.time);
```
**Out[2]=**
```text
2 0.1
```

### Properties and Relations

Boundary timestamps `frames[0].time` and `frames.at(-1).time` restore the oldest and newest retained frames respectively.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world);
recordStep(world, rec, 0.05);
recordStep(world, rec, 0.05);
const first = seekTime(world, rec, 0);
const last = seekTime(world, rec, 0.1);
assert.equal(first.index, 0);
assert.equal(last.index, 2);
console.log(first.index, last.index);
```
**Out[3]=**
```text
0 2
```

### Possible Issues

Non-finite times or times before the oldest / after the newest retained frame throw `RangeError: time outside retained history`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const rec = createRecording(world, 2);
recordStep(world, rec, 0.05);
recordStep(world, rec, 0.05);
const errOf = (t) => { try { seekTime(world, rec, t); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf(0);
const e2 = errOf(0.2);
const e3 = errOf(NaN);
assert.equal(e1, 'RangeError: time outside retained history');
assert.equal(e2, 'RangeError: time outside retained history');
assert.equal(e3, 'RangeError: time outside retained history');
console.log(e1);
```
**Out[4]=**
```text
RangeError: time outside retained history
```

## See Also

See [`seekFrame`](seekFrame.md) to seek by frame index, [`replay`](replay.md) to visit a range of frames, and [`createRecording`](createRecording.md).

[`seekFrame`](seekFrame.md) · [`replay`](replay.md) · [`createRecording`](createRecording.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/diagnostics.ts#L106)

<!-- END GENERATED -->
