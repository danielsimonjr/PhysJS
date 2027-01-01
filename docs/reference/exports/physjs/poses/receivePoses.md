[PhysJS Reference](../../index.md) / [Poses](index.md) / receivePoses

# receivePoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/poses.ts#L106)

**Usage**

```ts
receivePoses(data, count, lastSequence?)
```

`receivePoses(data, count, lastSequence?)` validates and decodes a little-endian `PJS1` pose frame for `count` bodies, returning `{ sequence, poses }` or `undefined` if `sequence <= lastSequence`.

## Import

```ts
import { receivePoses } from '@danielsimonjr/physjs';
```

## Details

- `data` is an `ArrayBuffer` emitted by `sendPoses`. `count` must be a non-negative safe integer matching `data.byteLength === 16 + count * 32`, little-endian magic `0x31534a50` (`'PJS1'`) at byte `0`, and uint32 body count at byte `4`; otherwise `RangeError: Invalid pose frame` is thrown.
- The float64 `sequence` at byte `8` must be a non-negative safe integer (`RangeError: Invalid frame sequence` otherwise). If `sequence <= lastSequence` (default `lastSequence = -1`), `receivePoses` ignores the late or duplicate packet and returns `undefined` without allocating or validating the pose payload.
- For newer packets, `receivePoses` reads `count * 8` little-endian float32 values (`[px, py, pz, 1, qx, qy, qz, qw]` per body, `[x, y, z, w]` quaternion order) into a fresh `PoseBuffer` and validates every float is finite, every 4th position element equals `1`, and every quaternion norm is within `1e-6` of `1` (`RangeError: Invalid pose data` or `RangeError: Invalid pose or rotation`).

### TypeScript signatures

```ts
function receivePoses(data: ArrayBuffer, count: number, lastSequence?: number): { sequence: number; poses: PoseBuffer; } | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, packPoses, receivePoses, sendPoses } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a `PJS1` frame sent by `sendPoses` and verify its sequence number and `[px, py, pz, 1, qx, qy, qz, qw]` pose data.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(world, { type: 'static', position: [1, 2, 3] });
const poses = packPoses(world, [b]);
let packet = null;
sendPoses({ readyState: 'open', bufferedAmount: 0, send: (d) => { packet = d; } }, 10, poses);
const frame = receivePoses(packet, 1);
assert.equal(frame.sequence, 10);
assert.deepEqual(Array.from(frame.poses), [1, 2, 3, 1, 0, 0, 0, 1]);
console.log(frame.sequence, Array.from(frame.poses));
```
**Out[1]=**
```text
10 [1,2,3,1,0,0,0,1]
```

### Scope

Late or duplicate packets (`sequence <= lastSequence`) return `undefined`, while strictly newer packets decode.

**In[2]:=**
```ts
const poses = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
let packet = null;
sendPoses({ readyState: 'open', bufferedAmount: 0, send: (d) => { packet = d; } }, 5, poses);
const dup = receivePoses(packet, 1, 5);
const late = receivePoses(packet, 1, 6);
const fresh = receivePoses(packet, 1, 4);
assert.equal(dup, undefined);
assert.equal(late, undefined);
assert.equal(fresh.sequence, 5);
console.log(String(dup), String(late), fresh.sequence);
```
**Out[2]=**
```text
undefined undefined 5
```

### Properties and Relations

An empty frame (`count = 0`, 16-byte header) with `sequence = 0` is accepted when `lastSequence` defaults to `-1`.

**In[3]:=**
```ts
let packet = null;
sendPoses({ readyState: 'open', bufferedAmount: 0, send: (d) => { packet = d; } }, 0, new Float32Array(0));
const frame = receivePoses(packet, 0);
assert.equal(packet.byteLength, 16);
assert.equal(frame.sequence, 0);
assert.equal(frame.poses.length, 0);
console.log(packet.byteLength, frame.sequence, frame.poses.length);
```
**Out[3]=**
```text
16 0 0
```

### Possible Issues

Wrong magic, wrong byte length or count, negative sequence, and corrupted non-unit quaternions throw `RangeError`.

**In[4]:=**
```ts
const poses = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
let packet = null;
sendPoses({ readyState: 'open', bufferedAmount: 0, send: (d) => { packet = d; } }, 1, poses);
const errOf = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const badQuat = packet.slice(0);
new DataView(badQuat).setFloat32(44, 0.5, true);
const e1 = errOf(() => receivePoses(new ArrayBuffer(16), 0));
const e2 = errOf(() => receivePoses(packet, 2));
const e3 = errOf(() => receivePoses(badQuat, 1));
const badSequence = packet.slice(0);
new DataView(badSequence).setFloat64(8, -1, true);
assert.equal(errOf(() => receivePoses(badSequence, 1)), 'RangeError: Invalid frame sequence');
assert.equal(e1, 'RangeError: Invalid pose frame');
assert.equal(e2, 'RangeError: Invalid pose frame');
assert.equal(e3, 'RangeError: Invalid pose or rotation');
console.log(e1, '|', e2, '|', e3);
```
**Out[4]=**
```text
RangeError: Invalid pose frame | RangeError: Invalid pose frame | RangeError: Invalid pose or rotation
```

## See Also

See [`sendPoses`](sendPoses.md) to serialize and transmit frames, [`packPoses`](packPoses.md) for the pose layout, and [`PoseBuffer`](PoseBuffer.md).

[`sendPoses`](sendPoses.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/poses.ts#L106)

<!-- END GENERATED -->
