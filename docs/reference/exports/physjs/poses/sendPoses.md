[PhysJS Reference](../../index.md) / [Poses](index.md) / sendPoses

# sendPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/poses.ts#L83)

**Usage**

```ts
sendPoses(channel, sequence, poses, budget?)
```

`sendPoses(channel, sequence, poses, budget?)` serializes a validated `PoseBuffer` into a little-endian `PJS1` binary frame and sends it on `channel` when open and within `budget`, returning `true` if sent or `false` if dropped.

## Import

```ts
import { sendPoses } from '@danielsimonjr/physjs';
```

## Details

- `sequence` must be a non-negative safe integer (`RangeError: Invalid frame sequence` otherwise). `budget` defaults to `16384` bytes and must be a non-negative safe integer (`RangeError: Invalid byte budget` otherwise).
- Frame size is `16 + poses.byteLength` bytes (`16 + 32 * count`). If `channel.readyState !== 'open'` or `channel.bufferedAmount + size > budget`, `sendPoses` returns `false` without calling `channel.send` or validating `poses`.
- When open and within budget, `sendPoses` validates `poses` (length divisible by `8`, all entries finite, every 4th position element `=== 1`, and every packed `[qx, qy, qz, qw]` quaternion norm within `1e-6` of `1`), throwing `RangeError: Invalid pose data` or `RangeError: Invalid pose or rotation` on invalid input.
- The binary wire layout (little-endian) is: uint32 magic `0x31534a50` (`'PJS1'`) at byte `0`, uint32 pose count (`poses.length / 8`) at byte `4`, float64 `sequence` at byte `8`, followed by `poses.length` float32 elements starting at byte `16`.

### TypeScript signatures

```ts
function sendPoses(channel: PoseChannel, sequence: number, poses: PoseBuffer, budget?: number): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, packPoses, receivePoses, sendPoses } from '@danielsimonjr/physjs';
```

### Basic Examples

Send a packed 2-body frame on an open `PoseChannel` and verify the `16 + 64 = 80`-byte `PJS1` packet.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [1, 2, 3] });
const b = addBody(world, { type: 'static', position: [4, 5, 6] });
const poses = packPoses(world, [a, b]);
const sent = [];
const channel = { readyState: 'open', bufferedAmount: 0, send: (buf) => sent.push(buf) };
const ok = sendPoses(channel, 42, poses);
assert.equal(ok, true);
assert.equal(sent.length, 1);
assert.equal(sent[0].byteLength, 80);
const view = new DataView(sent[0]);
assert.equal(view.getUint32(0, true), 0x31534a50);
assert.equal(view.getUint32(4, true), 2);
assert.equal(view.getFloat64(8, true), 42);
console.log(ok, sent[0].byteLength, view.getUint32(4, true), view.getFloat64(8, true));
```
**Out[1]=**
```text
true 80 2 42
```

### Scope

Back-pressure or a non-open channel drops the frame cleanly and returns `false`.

**In[2]:=**
```ts
const poses = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
let count = 0;
const closed = { readyState: 'closed', bufferedAmount: 0, send: () => { count++; } };
const congested = { readyState: 'open', bufferedAmount: 40, send: () => { count++; } };
const r1 = sendPoses(closed, 0, poses);
const r2 = sendPoses(congested, 1, poses, 64);
assert.equal(r1, false);
assert.equal(r2, false);
assert.equal(count, 0);
console.log(r1, r2, count);
```
**Out[2]=**
```text
false false 0
```

### Properties and Relations

Frames emitted by `sendPoses` round-trip losslessly through `receivePoses`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(world, { type: 'static', position: [2, -1, 0.5], rotation: [0, 0, 0, 1] });
const poses = packPoses(world, [b]);
let packet = null;
const channel = { readyState: 'open', bufferedAmount: 0, send: (buf) => { packet = buf; } };
const ok = sendPoses(channel, 7, poses);
const decoded = receivePoses(packet, 1, 6);
assert.equal(ok, true);
assert.equal(decoded.sequence, 7);
assert.deepEqual(Array.from(decoded.poses), Array.from(poses));
console.log(decoded.sequence, Array.from(decoded.poses));
```
**Out[3]=**
```text
7 [2,-1,0.5,1,0,0,1,0]
```

### Possible Issues

Negative sequence numbers, negative budgets, and non-unit packed quaternions throw `RangeError`.

**In[4]:=**
```ts
const open = { readyState: 'open', bufferedAmount: 0, send: () => {} };
const good = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
const badQuat = new Float32Array([0, 0, 0, 1, 0, 0, 0, 2]);
const errOf = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf(() => sendPoses(open, -1, good));
const e2 = errOf(() => sendPoses(open, 0, good, -1));
const e3 = errOf(() => sendPoses(open, 0, badQuat));
assert.equal(e1, 'RangeError: Invalid frame sequence');
assert.equal(e2, 'RangeError: Invalid byte budget');
assert.equal(e3, 'RangeError: Invalid pose or rotation');
console.log(e1, '|', e2, '|', e3);
```
**Out[4]=**
```text
RangeError: Invalid frame sequence | RangeError: Invalid byte budget | RangeError: Invalid pose or rotation
```

## See Also

See [`receivePoses`](receivePoses.md) to decode and validate incoming frames, [`packPoses`](packPoses.md) to pack body poses, and [`PoseChannel`](PoseChannel.md).

[`receivePoses`](receivePoses.md) · [`packPoses`](packPoses.md) · [`PoseChannel`](PoseChannel.md) · [`PoseBuffer`](PoseBuffer.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/poses.ts#L83)

<!-- END GENERATED -->
