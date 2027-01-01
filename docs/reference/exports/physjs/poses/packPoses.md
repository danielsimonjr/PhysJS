[PhysJS Reference](../../index.md) / [Poses](index.md) / packPoses

# packPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/poses.ts#L22)

**Usage**

```ts
packPoses(world, bodies, out?)
```

`packPoses(world, bodies, out?)` packs the world positions and orientations of `bodies` into a `Float32Array` of 8 floats (two `vec4`s) per body in caller-supplied order: `[px, py, pz, 1, qx, qy, qz, qw]`.

## Import

```ts
import { packPoses } from '@danielsimonjr/physjs';
```

## Details

- `bodies` is a readonly array of live `BodyHandle`s in `world`. An invalid or removed handle throws a `RangeError`.
- `out` defaults to `new Float32Array(bodies.length * 8)`. When supplied, `out.length` must equal `bodies.length * 8`; otherwise `RangeError: Expected eight floats per pose` is thrown.
- Each 8-float stride stores `[px, py, pz, 1, qx, qy, qz, qw]` in float32 precision: world position in metres with `w = 1`, followed by the unit quaternion converted from PhysJS `[w, x, y, z]` storage to `[x, y, z, w]` shader order (for 2-D bodies, `[0, 0, sin(angle / 2), cos(angle / 2)]` with angle in radians about `+z`).
- Before returning `out`, `validatePoses(out)` verifies every element is finite, every 4th component (`out[8 * n + 3]`) is `1`, and every packed quaternion norm is within `1e-6` of `1`.
- Packed buffers are lossy float32 views meant for GPU upload (`uploadWebGL`, `uploadWebGPU`) or network transport (`sendPoses`); never feed them back into simulation state.

### TypeScript signatures

```ts
function packPoses(world: World, bodies: readonly BodyHandle[], out?: PoseBuffer): PoseBuffer
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, packPoses } from '@danielsimonjr/physjs';
```

### Basic Examples

Pack two 3-D bodies into a fresh `PoseBuffer` and inspect `[px, py, pz, 1, qx, qy, qz, qw]` layout.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [1, 2, 3] });
const b = addBody(world, { type: 'static', position: [-4, 0, 5], rotation: [0, 0, 1, 0] });
const buf = packPoses(world, [a, b]);
assert.equal(buf.length, 16);
assert.deepEqual(Array.from(buf.slice(0, 8)), [1, 2, 3, 1, 0, 0, 0, 1]);
assert.deepEqual(Array.from(buf.slice(8, 16)), [-4, 0, 5, 1, 0, 1, 0, 0]);
console.log(buf.length, Array.from(buf.slice(8, 16)));
```
**Out[1]=**
```text
16 [-4,0,5,1,0,1,0,0]
```

### Scope

Reuse a preallocated `Float32Array` buffer across frames and pack a 2-D body rotated by `pi / 2` rad about `+z`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const b = addBody(world, { type: 'static', position: [2, 3], rotation: [Math.PI / 2] });
const reusable = new Float32Array(8);
const returned = packPoses(world, [b], reusable);
assert.equal(returned, reusable);
assert.equal(returned[0], 2);
assert.equal(returned[1], 3);
assert.equal(returned[2], 0);
assert.equal(returned[3], 1);
assert.ok(Math.abs(returned[6] - Math.SQRT1_2) < 1e-6);
assert.ok(Math.abs(returned[7] - Math.SQRT1_2) < 1e-6);
console.log(returned === reusable, Number(returned[6].toFixed(4)), Number(returned[7].toFixed(4)));
```
**Out[2]=**
```text
true 0.7071 0.7071
```

### Properties and Relations

Output order matches the caller-supplied `bodies` array, and packing an empty list returns a zero-length `Float32Array`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const first = addBody(world, { type: 'static', position: [10, 0, 0] });
const second = addBody(world, { type: 'static', position: [20, 0, 0] });
const reversed = packPoses(world, [second, first]);
const empty = packPoses(world, []);
assert.equal(reversed[0], 20);
assert.equal(reversed[8], 10);
assert.equal(empty.length, 0);
console.log(reversed[0], reversed[8], empty.length);
```
**Out[3]=**
```text
20 10 0
```

### Possible Issues

Supplying an `out` buffer whose length is not `bodies.length * 8` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(world, { type: 'static' });
let err = '';
try {
  packPoses(world, [b], new Float32Array(4));
} catch (e) {
  err = e.name + ': ' + e.message;
}
assert.equal(err, 'RangeError: Expected eight floats per pose');
console.log(err);
```
**Out[4]=**
```text
RangeError: Expected eight floats per pose
```

## See Also

See [`PoseBuffer`](PoseBuffer.md), [`uploadWebGL`](uploadWebGL.md), [`uploadWebGPU`](uploadWebGPU.md), [`sendPoses`](sendPoses.md), [`receivePoses`](receivePoses.md), and [`syncFourTransform`](syncFourTransform.md).

[`PoseBuffer`](PoseBuffer.md) · [`uploadWebGL`](uploadWebGL.md) · [`uploadWebGPU`](uploadWebGPU.md) · [`sendPoses`](sendPoses.md) · [`receivePoses`](receivePoses.md) · [`syncFourTransform`](syncFourTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/poses.ts#L22)

<!-- END GENERATED -->
