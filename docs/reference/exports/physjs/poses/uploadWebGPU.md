[PhysJS Reference](../../index.md) / [Poses](index.md) / uploadWebGPU

# uploadWebGPU

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/poses.ts#L65)

**Usage**

```ts
uploadWebGPU(queue, buffer, poses)
```

`uploadWebGPU(queue, buffer, poses)` writes a packed `PoseBuffer` into a WebGPU destination buffer at byte offset `0` via `queue.writeBuffer(buffer, 0, poses)`.

## Import

```ts
import { uploadWebGPU } from '@danielsimonjr/physjs';
```

## Details

- `queue` is any object providing `writeBuffer(buffer, offset, data)` (such as `GPUQueue`), and `buffer` is the destination buffer handle (such as `GPUBuffer`, generic type `T`).
- `poses` is a `PoseBuffer` (`Float32Array<ArrayBuffer>`) produced by `packPoses` or `receivePoses` (8 float32 values per body: `[px, py, pz, 1, qx, qy, qz, qw]`).
- The destination `GPUBuffer` must be created with `GPUBufferUsage.COPY_DST` and at least `poses.byteLength` bytes of capacity.
- `uploadWebGPU` is a thin pass-through that does not validate `poses` or return a value.

### TypeScript signatures

```ts
function uploadWebGPU<T>(queue: { writeBuffer(buffer: T, offset: number, data: PoseBuffer): void; }, buffer: T, poses: PoseBuffer): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, packPoses, uploadWebGPU } from '@danielsimonjr/physjs';
```

### Basic Examples

Write a packed single-body pose buffer to a mock WebGPU queue and verify buffer identity, offset `0`, and 32-byte payload.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(world, { type: 'static', position: [1, 2, 3] });
const poses = packPoses(world, [b]);
const gpuBuffer = { label: 'poses', size: 64 };
const calls = [];
const queue = {
  writeBuffer: (buffer, offset, data) => calls.push({ buffer, offset, bytes: data.byteLength, data }),
};
uploadWebGPU(queue, gpuBuffer, poses);
assert.equal(calls.length, 1);
assert.equal(calls[0].buffer, gpuBuffer);
assert.equal(calls[0].offset, 0);
assert.equal(calls[0].bytes, 32);
assert.equal(calls[0].data, poses);
console.log(calls[0].buffer.label, calls[0].offset, calls[0].bytes);
```
**Out[1]=**
```text
poses 0 32
```

### Scope

Upload 3 packed bodies (96 bytes) into a generic buffer handle.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const bodies = [0, 1, 2].map((x) => addBody(world, { type: 'static', position: [x, 0, 0] }));
const poses = packPoses(world, bodies);
let bytes = 0;
const queue = { writeBuffer: (_buf, _off, data) => { bytes = data.byteLength; } };
uploadWebGPU(queue, { id: 1 }, poses);
assert.equal(bytes, 96);
console.log(bytes);
```
**Out[2]=**
```text
96
```

### Properties and Relations

`uploadWebGPU` forwards `buffer` and `poses` directly without cloning and returns `undefined`.

**In[3]:=**
```ts
const poses = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
const target = { id: 7 };
let seenBuf = null;
let seenData = null;
const ret = uploadWebGPU({ writeBuffer: (b, _o, d) => { seenBuf = b; seenData = d; } }, target, poses);
assert.equal(seenBuf, target);
assert.equal(seenData, poses);
assert.equal(ret, undefined);
console.log(seenBuf === target, seenData === poses, String(ret));
```
**Out[3]=**
```text
true true undefined
```

### Possible Issues

An exception thrown by the supplied `writeBuffer` (here a mock that rejects an undersized destination) propagates to the caller.

**In[4]:=**
```ts
const poses = new Float32Array(16);
const queue = {
  writeBuffer: (buf, _o, d) => {
    if (d.byteLength > buf.size) throw new RangeError('destination too small');
  },
};
let err = '';
try { uploadWebGPU(queue, { size: 32 }, poses); } catch (e) { err = e.name + ': ' + e.message; }
assert.equal(err, 'RangeError: destination too small');
console.log(err);
```
**Out[4]=**
```text
RangeError: destination too small
```

## See Also

See [`packPoses`](packPoses.md) to build `PoseBuffer` instances, [`uploadWebGL`](uploadWebGL.md) for the WebGL counterpart, and [`PoseBuffer`](PoseBuffer.md).

[`packPoses`](packPoses.md) · [`uploadWebGL`](uploadWebGL.md) · [`PoseBuffer`](PoseBuffer.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/poses.ts#L65)

<!-- END GENERATED -->
