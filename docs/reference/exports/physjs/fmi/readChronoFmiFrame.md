[PhysJS Reference](../../index.md) / [FMI](index.md) / readChronoFmiFrame

# readChronoFmiFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:128`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/frames.ts#L128)

**Usage**

```ts
readChronoFmiFrame(session, name)
```

`readChronoFmiFrame(session, name)` reads the 7 scalar pose variables of a Chrono `ChFrame` or `ChCoordsys` port from `session` and returns `{ position, rotation }` with the quaternion sign preserved.

## Import

```ts
import { readChronoFmiFrame } from '@danielsimonjr/physjs';
```

## Details

- Reads strictly through `session.real(key)` in order: `<name>.pos.x`, `.y`, `.z` (m) followed by `<name>.rot.e0`, `.e1`, `.e2`, `.e3` (dimensionless scalar-first unit quaternion `[w, x, y, z]`, `[cos(theta/2), sin(theta/2) * axis]` in radians). Any object implementing `{ real(name: string): number }` works, including sessions from `startFmi3`, `startFmi2`, and `startFmi3ModelExchange`.
- Ignores any `.pos_dt` or `.rot_dt` keys; use `readChronoFmiMovingFrame` when linear and angular velocities are also needed.
- The read quaternion is checked for length 4, finiteness, and norm within `1e-6` of `1` (`RangeError('expected a unit FMI frame rotation')` otherwise), then normalized via `quaternionNormalize` while keeping the reported sign (`[-1, 0, 0, 0]` stays `[-1, 0, 0, 0]`).
- Validation order: `TypeError('invalid FMI field name')` for an invalid `name` before reading; `RangeError('non-finite FMI frame component')` if `position` or `rotation` contains a non-finite number (position is read and checked before rotation). An FMI session's `real` throws first for an unknown variable (`RangeError('unknown FMI variable <name>')`) or a non-finite value (`RangeError('non-finite FMI output <name>')`), so the frame error applies to custom readers.

### TypeScript signatures

```ts
function readChronoFmiFrame(session: Pick<Fmi3Session, 'real'>, name: string): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { chronoFmiFrameValues, readChronoFmiFrame, readChronoFmiMovingFrame } from '@danielsimonjr/physjs';
```

### Basic Examples

Read back a packed pose and verify that the negative quaternion sign is preserved.

**In[1]:=**
```ts
const values = chronoFmiFrameValues('hub', { position: [1, 2, 3], rotation: [-1, 0, 0, 0] });
const frame = readChronoFmiFrame({ real: (key) => values[key] }, 'hub');
assert.deepEqual(frame.position, [1, 2, 3]);
assert.deepEqual(frame.rotation, [-1, 0, 0, 0]);
console.log(JSON.stringify(frame));
```
**Out[1]=**
```text
{"position":[1,2,3],"rotation":[-1,0,0,0]}
```

### Scope

Reading a moving frame's record consumes only the 7 pose keys and leaves velocity keys untouched.

**In[2]:=**
```ts
const values = chronoFmiFrameValues('hub', {
  position: [1, 2, 3],
  rotation: [0.5, 0.5, 0.5, 0.5],
  linearVelocity: [4, 5, 6],
  angularVelocity: [0, 0, 7],
});
const seen = [];
const frame = readChronoFmiFrame({ real: (key) => { seen.push(key); return values[key]; } }, 'hub');
assert.equal(seen.length, 7);
assert.deepEqual(frame.position, [1, 2, 3]);
assert.deepEqual(frame.rotation, [0.5, 0.5, 0.5, 0.5]);
console.log(seen.length, JSON.stringify(frame.rotation));
```
**Out[2]=**
```text
7 [0.5,0.5,0.5,0.5]
```

### Properties and Relations

The pose returned by `readChronoFmiFrame` matches the `{ position, rotation }` portion of `readChronoFmiMovingFrame`.

**In[3]:=**
```ts
const values = chronoFmiFrameValues('hub', {
  position: [1, 2, 3],
  rotation: [1, 0, 0, 0],
  linearVelocity: [0, 0, 0],
  angularVelocity: [0, 0, 4],
});
const reader = { real: (key) => values[key] };
const pose = readChronoFmiFrame(reader, 'hub');
const moving = readChronoFmiMovingFrame(reader, 'hub');
assert.deepEqual(pose, { position: moving.position, rotation: moving.rotation });
assert.deepEqual(moving.angularVelocity, [0, 0, 4]);
console.log(JSON.stringify(pose.position), JSON.stringify(moving.angularVelocity));
```
**Out[3]=**
```text
[1,2,3] [0,0,4]
```

### Possible Issues

Non-unit quaternions, non-finite scalars, and blank port names throw descriptive errors.

**In[4]:=**
```ts
const errs = [];
const cases = [
  () => readChronoFmiFrame({ real: (k) => (k === 'a.rot.e0' ? 2 : 0) }, 'a'),
  () => readChronoFmiFrame({ real: () => NaN }, 'a'),
  () => readChronoFmiFrame({ real: () => 0 }, '   '),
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
  'RangeError: non-finite FMI frame component',
  'TypeError: invalid FMI field name',
]);
console.log(errs.length, errs[0]);
```
**Out[4]=**
```text
3 RangeError: expected a unit FMI frame rotation
```

## See Also

See [`chronoFmiFrameValues`](chronoFmiFrameValues.md) for the inverse packer, [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) to also read linear and angular velocities, and [`fmiBodyFrame`](fmiBodyFrame.md) to sample a world body.

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L128`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/frames.ts#L128)

<!-- END GENERATED -->
