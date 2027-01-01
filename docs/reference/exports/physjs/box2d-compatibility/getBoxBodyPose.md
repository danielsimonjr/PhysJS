[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / getBoxBodyPose

# getBoxBodyPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-mass.ts:145`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-mass.ts#L145)

**Usage**

```ts
getBoxBodyPose(world, body, frames)
```

`getBoxBodyPose(world, body, frames)` converts the stored PhysJS principal mass-frame pose of `body` back to its native Box body origin position and rotation using `frames`.

## Import

```ts
import { getBoxBodyPose } from '@danielsimonjr/physjs';
```

## Details

- PhysJS stores each body's pose at its centre of mass aligned with principal inertia axes, whereas native Box bodies keep a user-defined origin separate from the centre of mass. Pass `bodyFrames` from `decodeBoxSnapshot` or `replayBoxRecording` for the current world, or `bodyFrameHistory.get(index)` for a retained replay frame.
- Each `BoxBodyFrame` stores `{ center, rotation }` in 3-D coordinates (`center` in m, `rotation` as a `[w, x, y, z]` unit quaternion, even in 2-D worlds where BoxMass restricts frames to `center[2] === 0` and identity `[1, 0, 0, 0]`).
- When `frames.get(body)` is present, `getBoxBodyPose` computes `q = quaternionMultiply(quat(rotation), quaternionConjugate(frame.rotation))` and returns `position = sub(pad(position), quaternionRotate(q, frame.center)).slice(0, world.dims)`. In 3-D `rotation` is `q` (`[w, x, y, z]`); in 2-D `rotation` is the stored `[angle]` in radians about `+z`.
- If `body` is absent from `frames`, the stored `{ position, rotation }` from `getPosition` and `getRotation` is returned unchanged without throwing. A stale or invalid `body` handle throws `RangeError` during the underlying `getPosition` / `getRotation` lookup.

### TypeScript signatures

```ts
function getBoxBodyPose(world: World, body: BodyHandle, frames: ReadonlyMap<BodyHandle, BoxBodyFrame>): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getBoxBodyPose, getRotation, removeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

In 2-D, a body whose centre of mass sits 0.5 m along `+x` from its native origin recovers its origin 0.5 m back along `-x`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [3, 1] });
const frames = new Map([[body, { center: [0.5, 0, 0], rotation: [1, 0, 0, 0] }]]);
const pose = getBoxBodyPose(world, body, frames);
assert.deepEqual(pose.position, [2.5, 1]);
assert.deepEqual(pose.rotation, [0]);
console.log(pose.position, pose.rotation);
```
**Out[1]=**
```text
[2.5,1] [0]
```

### Scope

In 3-D, `getBoxBodyPose` conjugates out the principal-axis quaternion `[w, x, y, z]` and subtracts the rotated centre offset.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', position: [0, 2, 1], rotation: [0, 1, 0, 0] });
const frames = new Map([[body, { center: [1, 0, 0], rotation: [0, 0, 0, 1] }]]);
const pose = getBoxBodyPose(world, body, frames);
assert.deepEqual(pose.position, [1, 2, 1]);
assert.deepEqual(pose.rotation, [0, 0, 1, 0]);
console.log(pose.position, pose.rotation);
```
**Out[2]=**
```text
[1,2,1] [0,0,1,0]
```

### Properties and Relations

Multiplying the returned native quaternion by `frame.rotation` recovers the stored PhysJS rotation, and an empty `frames` map passes the stored pose through unchanged.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', position: [0, 2, 1], rotation: [0, 1, 0, 0] });
const frame = { center: [1, 0, 0], rotation: [0, 0, 0, 1] };
const native = getBoxBodyPose(world, body, new Map([[body, frame]]));
const a = native.rotation;
const b = frame.rotation;
const composed = [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
const storedRot = getRotation(world, body);
const passthrough = getBoxBodyPose(world, body, new Map());
assert.deepEqual(composed, storedRot);
assert.deepEqual(passthrough.position, [0, 2, 1]);
assert.deepEqual(passthrough.rotation, storedRot);
console.log(composed, passthrough.position);
```
**Out[3]=**
```text
[0,1,0,0] [0,2,1]
```

### Possible Issues

A body missing from `frames` returns its stored pose with no error, while a removed body handle throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const stray = addBody(world, { type: 'static', position: [5, 0, 0] });
const removed = addBody(world, { type: 'static', position: [1, 0, 0] });
const strayPose = getBoxBodyPose(world, stray, new Map());
removeBody(world, removed);
let isRangeError = false;
try {
  getBoxBodyPose(world, removed, new Map());
} catch (e) {
  isRangeError = e instanceof RangeError;
}
assert.deepEqual(strayPose.position, [5, 0, 0]);
assert.equal(isRangeError, true);
console.log(strayPose.position, isRangeError);
```
**Out[4]=**
```text
[5,0,0] true
```

## See Also

See [`BoxBodyFrame`](BoxBodyFrame.md) for the frame record shape, and [`decodeBoxSnapshot`](decodeBoxSnapshot.md), [`replayBoxCommands`](replayBoxCommands.md), and [`replayBoxRecording`](replayBoxRecording.md) for `bodyFrames` and `bodyFrameHistory`.

[`BoxBodyFrame`](BoxBodyFrame.md) · [`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxCommands`](replayBoxCommands.md) · [`replayBoxRecording`](replayBoxRecording.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-mass.ts#L145`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-mass.ts#L145)

<!-- END GENERATED -->
