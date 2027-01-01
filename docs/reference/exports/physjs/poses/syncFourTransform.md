[PhysJS Reference](../../index.md) / [Poses](index.md) / syncFourTransform

# syncFourTransform

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/poses.ts#L11)

**Usage**

```ts
syncFourTransform(world, body, target)
```

`syncFourTransform(world, body, target)` copies the binary64 world position and orientation of `body` in `world` into a `FourTransform` target, reordering the PhysJS `[w, x, y, z]` quaternion to `(x, y, z, w)`.

## Import

```ts
import { syncFourTransform } from '@danielsimonjr/physjs';
```

## Details

- `body` must be a live body handle in `world`; an invalid or removed handle throws a `RangeError`.
- `target` is any object satisfying `FourTransform` (`{ position: { set(x, y, z) }, rotation: { set(x, y, z, w) } }`), such as a fourJS `scene.Transform` with identity parent and zero pivot.
- Calls `target.position.set(px, py, pz)` in metres and `target.rotation.set(qx, qy, qz, qw)` in full IEEE 754 binary64 precision so fourJS dirty flags are triggered without float32 quantization.
- In 2-D worlds, `world.bodies.fields.position` stores `[x, y, 0]` and `rotation` stores the unit quaternion `[cos(angle / 2), 0, 0, sin(angle / 2)]` (angle in radians about `+z`), so `target.rotation.set` receives `(0, 0, sin(angle / 2), cos(angle / 2))`.

### TypeScript signatures

```ts
function syncFourTransform(world: World, body: BodyHandle, target: FourTransform): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, removeBody, syncFourTransform } from '@danielsimonjr/physjs';
```

### Basic Examples

Copy a 3-D body's position and `[w, x, y, z]` unit quaternion into a `FourTransform`, verifying `(x, y, z, w)` component order.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const half = Math.PI / 4;
const body = addBody(world, {
  type: 'dynamic',
  mass: 1,
  position: [1.5, -2, 3.25],
  rotation: [Math.cos(half), 0, Math.sin(half), 0],
});
const pos = [];
const rot = [];
const target = {
  position: { set: (x, y, z) => pos.push(x, y, z) },
  rotation: { set: (x, y, z, w) => rot.push(x, y, z, w) },
};
syncFourTransform(world, body, target);
assert.deepEqual(pos, [1.5, -2, 3.25]);
assert.ok(Math.abs(rot[0] - 0) < 1e-12);
assert.ok(Math.abs(rot[1] - Math.SQRT1_2) < 1e-12);
assert.ok(Math.abs(rot[2] - 0) < 1e-12);
assert.ok(Math.abs(rot[3] - Math.SQRT1_2) < 1e-12);
console.log(pos, rot.map((v) => Number(v.toFixed(4))));
```
**Out[1]=**
```text
[1.5,-2,3.25] [0,0.7071,0,0.7071]
```

### Scope

In a 2-D world, a planar angle of `pi / 2` rad about `+z` maps to `position = (2, 3, 0)` and `rotation = (0, 0, sin(pi/4), cos(pi/4))`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [2, 3], rotation: [Math.PI / 2] });
let p = null;
let r = null;
syncFourTransform(world, body, {
  position: { set: (x, y, z) => { p = [x, y, z]; } },
  rotation: { set: (x, y, z, w) => { r = [x, y, z, w]; } },
});
assert.deepEqual(p, [2, 3, 0]);
assert.ok(Math.abs(r[0]) < 1e-12);
assert.ok(Math.abs(r[1]) < 1e-12);
assert.ok(Math.abs(r[2] - Math.SQRT1_2) < 1e-12);
assert.ok(Math.abs(r[3] - Math.SQRT1_2) < 1e-12);
console.log(p, r.map((v) => Number(v.toFixed(4))));
```
**Out[2]=**
```text
[2,3,0] [0,0,0.7071,0.7071]
```

### Properties and Relations

`syncFourTransform` preserves binary64 precision beyond float32 limits (unlike `packPoses`, which quantizes to `Float32Array`).

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const preciseX = 1 + 1e-12;
const body = addBody(world, { type: 'static', position: [preciseX, 0, 0] });
let syncedX = 0;
syncFourTransform(world, body, {
  position: { set: (x) => { syncedX = x; } },
  rotation: { set: () => {} },
});
assert.equal(syncedX, preciseX);
assert.notEqual(Math.fround(preciseX), preciseX);
console.log(syncedX === preciseX, Math.fround(preciseX) === preciseX);
```
**Out[3]=**
```text
true false
```

### Possible Issues

Passing a removed or invalid body handle throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
removeBody(world, body);
let isRangeError = false;
try {
  syncFourTransform(world, body, { position: { set: () => {} }, rotation: { set: () => {} } });
} catch (e) {
  isRangeError = e instanceof RangeError;
}
assert.equal(isRangeError, true);
console.log(isRangeError);
```
**Out[4]=**
```text
true
```

## See Also

See [`FourTransform`](FourTransform.md) for the target interface, and [`packPoses`](packPoses.md) for batched float32 GPU pose buffers.

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/poses.ts#L11)

<!-- END GENERATED -->
