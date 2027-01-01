[PhysJS Reference](../../index.md) / [Poses](index.md) / uploadWebGL

# uploadWebGL

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/poses.ts#L54)

**Usage**

```ts
uploadWebGL(gl, poses)
```

`uploadWebGL(gl, poses)` uploads a packed `PoseBuffer` into the currently bound WebGL `ARRAY_BUFFER` at byte offset `0` via `gl.bufferSubData(gl.ARRAY_BUFFER, 0, poses)`.

## Import

```ts
import { uploadWebGL } from '@danielsimonjr/physjs';
```

## Details

- `gl` is any object providing the `ARRAY_BUFFER` target constant and a `bufferSubData(target, offset, data)` method (such as `WebGLRenderingContext` or `WebGL2RenderingContext`).
- `poses` is a `PoseBuffer` (`Float32Array<ArrayBuffer>`) produced by `packPoses` or `receivePoses` (8 float32 values per body: `[px, py, pz, 1, qx, qy, qz, qw]`).
- The caller is responsible for binding and allocating an `ARRAY_BUFFER` of at least `poses.byteLength` bytes before calling `uploadWebGL`.
- `uploadWebGL` is a thin pass-through that does not validate `poses` or return a value.

### TypeScript signatures

```ts
function uploadWebGL(gl: { ARRAY_BUFFER: number; bufferSubData(target: number, offset: number, data: PoseBuffer): void; }, poses: PoseBuffer): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, packPoses, uploadWebGL } from '@danielsimonjr/physjs';
```

### Basic Examples

Upload a packed single-body pose buffer to a mock WebGL context and confirm `ARRAY_BUFFER` target, offset `0`, and 32-byte payload.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(world, { type: 'static', position: [3, 4, 5] });
const poses = packPoses(world, [b]);
const calls = [];
const gl = {
  ARRAY_BUFFER: 0x8892,
  bufferSubData: (target, offset, data) => calls.push({ target, offset, bytes: data.byteLength, data }),
};
uploadWebGL(gl, poses);
assert.equal(calls.length, 1);
assert.equal(calls[0].target, 0x8892);
assert.equal(calls[0].offset, 0);
assert.equal(calls[0].bytes, 32);
assert.equal(calls[0].data, poses);
console.log(calls[0].target, calls[0].offset, calls[0].bytes);
```
**Out[1]=**
```text
34962 0 32
```

### Scope

Upload multiple packed bodies (2 bodies = 64 bytes) in one `bufferSubData` call.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [1, 0, 0] });
const b = addBody(world, { type: 'static', position: [2, 0, 0] });
const poses = packPoses(world, [a, b]);
let uploadedBytes = 0;
const gl = { ARRAY_BUFFER: 0x8892, bufferSubData: (_t, _o, data) => { uploadedBytes = data.byteLength; } };
uploadWebGL(gl, poses);
assert.equal(uploadedBytes, 64);
console.log(uploadedBytes);
```
**Out[2]=**
```text
64
```

### Properties and Relations

`uploadWebGL` passes the exact `PoseBuffer` instance unchanged without copying and returns `undefined`.

**In[3]:=**
```ts
const poses = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
let ref = null;
const gl = { ARRAY_BUFFER: 0x8892, bufferSubData: (_t, _o, d) => { ref = d; } };
const ret = uploadWebGL(gl, poses);
assert.equal(ref, poses);
assert.equal(ret, undefined);
console.log(ref === poses, String(ret));
```
**Out[3]=**
```text
true undefined
```

### Possible Issues

An exception thrown by the supplied `bufferSubData` (here a mock that rejects payloads over 32 bytes) propagates to the caller.

**In[4]:=**
```ts
const poses = new Float32Array(16);
const gl = {
  ARRAY_BUFFER: 0x8892,
  bufferSubData: (_t, _o, d) => {
    if (d.byteLength > 32) throw new RangeError('buffer too small');
  },
};
let err = '';
try { uploadWebGL(gl, poses); } catch (e) { err = e.name + ': ' + e.message; }
assert.equal(err, 'RangeError: buffer too small');
console.log(err);
```
**Out[4]=**
```text
RangeError: buffer too small
```

## See Also

See [`packPoses`](packPoses.md) to build `PoseBuffer` instances, [`uploadWebGPU`](uploadWebGPU.md) for the WebGPU counterpart, and [`PoseBuffer`](PoseBuffer.md).

[`packPoses`](packPoses.md) · [`uploadWebGPU`](uploadWebGPU.md) · [`PoseBuffer`](PoseBuffer.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/poses.ts#L54)

<!-- END GENERATED -->
