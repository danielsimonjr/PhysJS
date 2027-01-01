[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / replay

# replay

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:121`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L121)

**Usage**

```ts
replay(world, recording, visit, from?, to?)
```

`replay(world, recording, visit, from?, to?)` restores each retained frame from `from` through `to` inclusive (forward or backward), invoking `visit(world, frame)` after each restoration and leaving `world` at frame `to`.

## Import

```ts
import { replay } from '@danielsimonjr/physjs';
```

## Details

- `from` defaults to the oldest retained frame index (`recording.frames[0].index`) and `to` defaults to the newest retained frame index (`recording.frames.at(-1).index`).
- Both endpoints are validated up front via `at(recording, from)` and `at(recording, to)`, so an out-of-range or non-integer `from` or `to` throws `RangeError: frame outside retained history` before restoring any frame or invoking `visit`.
- Direction is chosen automatically: `from < to` steps forward by `+1`; `from > to` steps backward by `-1`; `from === to` visits that single frame once.
- Each iteration restores `world` in place via `seekFrame(world, recording, i)` before calling `visit(world, frame)`. On return, `world` remains at frame `to`.

### TypeScript signatures

```ts
function replay(world: World, recording: WorldRecording, visit: (world: World, frame: RecordedFrame) => void, from?: number, to?: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createRecording, createWorld, getPosition, recordStep, replay } from '@danielsimonjr/physjs';
```

### Basic Examples

Replay all retained frames forward and collect each frame's index and falling body height.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 10] });
const rec = createRecording(world);
recordStep(world, rec, 0.1);
recordStep(world, rec, 0.1);
const seen = [];
replay(world, rec, (w, frame) => {
  seen.push({ index: frame.index, y: Number(getPosition(w, body)[1].toFixed(2)) });
});
assert.equal(seen.length, 3);
assert.deepEqual(seen.map((s) => s.index), [0, 1, 2]);
assert.equal(seen[0].y, 10);
assert.ok(seen[2].y < seen[1].y && seen[1].y < seen[0].y);
assert.equal(world.steps, 2);
console.log(seen.map((s) => s.index), world.steps);
```
**Out[1]=**
```text
[0,1,2] 2
```

### Scope

Pass `from > to` to scrub backward through a sub-range and leave `world` restored at `to`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world);
recordStep(world, rec, 0.05);
recordStep(world, rec, 0.05);
recordStep(world, rec, 0.05);
const indices = [];
replay(world, rec, (_w, f) => indices.push(f.index), 3, 1);
assert.deepEqual(indices, [3, 2, 1]);
assert.equal(world.steps, 1);
console.log(indices, world.steps);
```
**Out[2]=**
```text
[3,2,1] 1
```

### Properties and Relations

Setting `from === to` visits exactly one frame and restores `world` to that frame.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world);
recordStep(world, rec, 0.05);
recordStep(world, rec, 0.05);
const visited = [];
replay(world, rec, (_w, f) => visited.push(f.index), 1, 1);
assert.deepEqual(visited, [1]);
assert.equal(world.steps, 1);
console.log(visited, world.steps);
```
**Out[3]=**
```text
[1] 1
```

### Possible Issues

An out-of-range `from` or `to` throws `RangeError` before invoking `visit` or modifying `world`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const rec = createRecording(world);
recordStep(world, rec, 0.05);
let calls = 0;
let err = '';
try {
  replay(world, rec, () => { calls++; }, 0, 5);
} catch (e) {
  err = e.name + ': ' + e.message;
}
assert.equal(calls, 0);
assert.equal(world.steps, 1);
assert.equal(err, 'RangeError: frame outside retained history');
console.log(calls, world.steps, err);
```
**Out[4]=**
```text
0 1 RangeError: frame outside retained history
```

## See Also

See [`seekFrame`](seekFrame.md) and [`seekTime`](seekTime.md) for single-frame seeks, [`createRecording`](createRecording.md), and [`RecordedFrame`](RecordedFrame.md).

[`seekFrame`](seekFrame.md) · [`seekTime`](seekTime.md) · [`createRecording`](createRecording.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L121`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L121)

<!-- END GENERATED -->
