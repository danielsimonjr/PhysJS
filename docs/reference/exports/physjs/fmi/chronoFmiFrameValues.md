[PhysJS Reference](../../index.md) / [FMI](index.md) / chronoFmiFrameValues

# chronoFmiFrameValues

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/frames.ts#L94)

**Usage**

```ts
chronoFmiFrameValues(name, frame)
```

`chronoFmiFrameValues(name, frame)` packs a 3-D Chrono `ChFrame` (position and rotation) or `ChFrameMoving` (adding linear and angular velocity) into a prototype-less map of scalar FMI variable names and numbers.

## Import

```ts
import { chronoFmiFrameValues } from '@danielsimonjr/physjs';
```

## Details

- Always writes 7 pose keys: `<name>.pos.x|y|z` (m) and `<name>.rot.e0..e3` (dimensionless scalar-first unit quaternion `[w, x, y, z]`). When either `linearVelocity` or `angularVelocity` is present on `frame`, both must be present (otherwise `TypeError('incomplete FMI frame velocity')`), and 7 velocity keys are appended: `<name>.pos_dt.x|y|z` (m/s) and `<name>.rot_dt.e0..e3` (1/s), totaling 14 keys.
- `rotation` is validated before `position`: it must have length 4, all finite components, and Euclidean norm within `1e-6` of `1` (`RangeError('expected a unit FMI frame rotation')` otherwise), then renormalized via `quaternionNormalize` while preserving the quaternion sign (`[-1, 0, 0, 0]` remains `e0 = -1`).
- The quaternion derivative port `<name>.rot_dt` stores `q_dot = 0.5 * ([0, wx, wy, wz] * q)` in parent (world) space, where `angularVelocity` is in rad/s and `q` is the normalized scalar-first `[w, x, y, z]` rotation (`[cos(theta/2), sin(theta/2) * axis]`). `readChronoFmiMovingFrame` inverts this relation.
- Validation errors: `TypeError('invalid FMI field name')` for a non-string, empty, whitespace-only, or NUL-containing `name`; `RangeError('unexpected FMI frame dimension')` for wrong vector/quaternion length (must be 3 for position/velocities, 4 for rotation); `RangeError('non-finite FMI frame component')` for `NaN` or `±Infinity`.
- Returns a `null`-prototype object (`Object.create(null)`) with keys inserted in deterministic order (`pos`, `rot`, then `pos_dt`, `rot_dt`).

### TypeScript signatures

```ts
function chronoFmiFrameValues(name: string, frame: (Pick<FmiMovingFrame, 'position' | 'rotation'> & { readonly linearVelocity?: never; readonly angularVelocity?: never; }) | FmiMovingFrame): Record<string, number>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { chronoFmiFrameValues, chronoFmiQuaternion, chronoFmiVector, readChronoFmiFrame } from '@danielsimonjr/physjs';
```

### Basic Examples

Pack a stationary frame into 7 scalar pose keys while preserving the negative quaternion sign.

**In[1]:=**
```ts
const values = chronoFmiFrameValues('a', { position: [1, 2, 3], rotation: [-1, 0, 0, 0] });
assert.equal(Object.keys(values).length, 7);
assert.equal(values['a.pos.x'], 1);
assert.equal(values['a.pos.y'], 2);
assert.equal(values['a.pos.z'], 3);
assert.equal(values['a.rot.e0'], -1);
assert.equal(Object.getPrototypeOf(values), null);
console.log(Object.keys(values).length, values['a.pos.z'], values['a.rot.e0']);
```
**Out[1]=**
```text
7 3 -1
```

### Scope

Pack a moving frame into all 14 scalar keys and round-trip the pose through `readChronoFmiFrame`.

**In[2]:=**
```ts
const values = chronoFmiFrameValues('hub', {
  position: [1, 2, 3],
  rotation: [1, 0, 0, 0],
  linearVelocity: [4, 0, 0],
  angularVelocity: [0, 0, 2],
});
const pose = readChronoFmiFrame({ real: (key) => values[key] }, 'hub');
assert.equal(Object.keys(values).length, 14);
assert.equal(values['hub.pos_dt.x'], 4);
assert.deepEqual(pose.position, [1, 2, 3]);
assert.deepEqual(pose.rotation, [1, 0, 0, 0]);
console.log(Object.keys(values).length, values['hub.pos_dt.x'], JSON.stringify(pose.position));
```
**Out[2]=**
```text
14 4 [1,2,3]
```

### Properties and Relations

For identity rotation and `angularVelocity = [1, 2, 3]` rad/s, `<name>.rot_dt` equals `0.5 * [0, 1, 2, 3] = [0, 0.5, 1, 1.5]`.

**In[3]:=**
```ts
const values = chronoFmiFrameValues('hub', {
  position: [0, 0, 0],
  rotation: [1, 0, 0, 0],
  linearVelocity: [0, 0, 0],
  angularVelocity: [1, 2, 3],
});
const rotDt = chronoFmiQuaternion('hub.rot_dt').map((key) => values[key]);
const posKeys = chronoFmiVector('hub.pos');
assert.deepEqual(rotDt, [0, 0.5, 1, 1.5]);
assert.equal(posKeys.length, 3);
console.log(JSON.stringify(rotDt));
```
**Out[3]=**
```text
[0,0.5,1,1.5]
```

### Possible Issues

Non-unit quaternions, 2-D positions, incomplete velocities, and non-finite components throw descriptive errors.

**In[4]:=**
```ts
const errs = [];
const cases = [
  () => chronoFmiFrameValues('a', { position: [0, 0, 0], rotation: [1, 1, 0, 0] }),
  () => chronoFmiFrameValues('a', { position: [1, 2], rotation: [1, 0, 0, 0] }),
  () => chronoFmiFrameValues('a', { position: [0, 0, 0], rotation: [1, 0, 0, 0], linearVelocity: [1, 0, 0] }),
  () => chronoFmiFrameValues('a', { position: [0, NaN, 0], rotation: [1, 0, 0, 0] }),
];
for (const fn of cases) {
  try {
    fn();
  } catch (err) {
    errs.push(err.name + ': ' + err.message);
  }
}
assert.deepEqual(errs, [
  'RangeError: expected a unit FMI frame rotation',
  'RangeError: unexpected FMI frame dimension',
  'TypeError: incomplete FMI frame velocity',
  'RangeError: non-finite FMI frame component',
]);
console.log(errs.length, errs[0], '|', errs[2]);
```
**Out[4]=**
```text
4 RangeError: expected a unit FMI frame rotation | TypeError: incomplete FMI frame velocity
```

## See Also

See [`chronoFmiVector`](chronoFmiVector.md) and [`chronoFmiQuaternion`](chronoFmiQuaternion.md) for the scalar port naming helpers, [`fmiBodyFrame`](fmiBodyFrame.md) for sampling a world body, and [`readChronoFmiFrame`](readChronoFmiFrame.md) and [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) for reading packed frames back.

[`chronoFmiVector`](chronoFmiVector.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md) · [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/frames.ts#L94)

<!-- END GENERATED -->
