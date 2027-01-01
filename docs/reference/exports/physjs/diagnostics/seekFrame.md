[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / seekFrame

# seekFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/diagnostics.ts#L99)

**Usage**

```ts
seekFrame(world, recording, index)
```

`seekFrame(world, recording, index)` restores `world` to the retained snapshot at original frame `index` via `restore` and returns that `RecordedFrame`.

## Import

```ts
import { seekFrame } from '@danielsimonjr/physjs';
```

## Details

- `index` is the original monotonic frame index assigned when the frame was recorded (not necessarily the array offset in `recording.frames` once earlier frames have been evicted).
- If `index` is not a safe integer or falls outside the currently retained range (`[frames[0].index, frames.at(-1).index]`), `RangeError: frame outside retained history` is thrown without modifying `world`.
- Restoration mutates `world` in place via `restore(world, frame.state)`, restoring exact body poses, velocities, handles, solver caches, events, and clock counters (`time`, `steps`). Only use trusted recordings.

### TypeScript signatures

```ts
function seekFrame(world: World, recording: WorldRecording, index: number): RecordedFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, checksum, createRecording, createWorld, getPosition, recordStep, seekFrame } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a falling body 3 times, then rewind to frame `0` and verify the exact initial position and world checksum are restored.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 5] });
const h0 = checksum(world);
const rec = createRecording(world);
recordStep(world, rec, 0.1);
recordStep(world, rec, 0.1);
recordStep(world, rec, 0.1);
const y3 = getPosition(world, body)[1];
const f0 = seekFrame(world, rec, 0);
const y0 = getPosition(world, body)[1];
assert.ok(y3 < 5);
assert.equal(f0.index, 0);
assert.equal(y0, 5);
assert.equal(world.steps, 0);
assert.equal(checksum(world), h0);
console.log(f0.index, y0, checksum(world) === h0);
```
**Out[1]=**
```text
0 5 true
```

### Scope

After ring-buffer eviction (`capacity = 2`), seeking still addresses retained frames by their original index (`2`, `3`).

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world, 2);
recordStep(world, rec, 0.01);
recordStep(world, rec, 0.01);
recordStep(world, rec, 0.01);
const f2 = seekFrame(world, rec, 2);
assert.equal(f2.index, 2);
assert.equal(world.steps, 2);
assert.ok(Math.abs(world.time - 0.02) < 1e-12);
console.log(f2.index, world.steps, world.time);
```
**Out[2]=**
```text
2 2 0.02
```

### Properties and Relations

Seeking back and forth between retained frames is deterministic and reproduces identical checksums.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
addBody(world, { type: 'dynamic', mass: 1, position: [0, 2] });
const rec = createRecording(world);
recordStep(world, rec, 0.05);
const h1 = checksum(world);
recordStep(world, rec, 0.05);
seekFrame(world, rec, 0);
seekFrame(world, rec, 1);
assert.equal(checksum(world), h1);
assert.equal(world.steps, 1);
console.log(world.steps, checksum(world) === h1);
```
**Out[3]=**
```text
1 true
```

### Possible Issues

Requesting an evicted, future, or non-integer frame index throws `RangeError: frame outside retained history`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const rec = createRecording(world, 2);
recordStep(world, rec, 0.01);
recordStep(world, rec, 0.01);
const errOf = (idx) => { try { seekFrame(world, rec, idx); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf(0);
const e2 = errOf(9);
const e3 = errOf(1.5);
assert.equal(e1, 'RangeError: frame outside retained history');
assert.equal(e2, 'RangeError: frame outside retained history');
assert.equal(e3, 'RangeError: frame outside retained history');
console.log(e1);
```
**Out[4]=**
```text
RangeError: frame outside retained history
```

## See Also

See [`seekTime`](seekTime.md) to seek by simulation time, [`replay`](replay.md) to iterate across a range of frames, [`createRecording`](createRecording.md), and [`restore`](../world/restore.md).

[`seekTime`](seekTime.md) · [`replay`](replay.md) · [`createRecording`](createRecording.md) · [`restore`](../world/restore.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/diagnostics.ts#L99)

<!-- END GENERATED -->
