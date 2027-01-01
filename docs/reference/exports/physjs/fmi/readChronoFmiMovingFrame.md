[PhysJS Reference](../../index.md) / [FMI](index.md) / readChronoFmiMovingFrame

# readChronoFmiMovingFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:139`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/frames.ts#L139)

**Usage**

```ts
readChronoFmiMovingFrame(session, name)
```

`readChronoFmiMovingFrame(session, name)` reads the 14 scalar pose and derivative variables of a Chrono `ChFrameMoving` port from `session` and converts the parent-space quaternion derivative `rot_dt` into a world angular velocity in rad/s.

## Import

```ts
import { readChronoFmiMovingFrame } from '@danielsimonjr/physjs';
```

## Details

- Reads through `session.real(key)`: first calls `readChronoFmiFrame(session, name)` for `<name>.pos.x|y|z` (m) and `<name>.rot.e0..e3` (dimensionless scalar-first unit quaternion `[w, x, y, z]`), then reads `<name>.pos_dt.x|y|z` (m/s) and `<name>.rot_dt.e0..e3` (1/s).
- Computes `pure = quaternionMultiply(rot_dt, quaternionConjugate(rotation))`. The scalar component must satisfy `|pure[0]| <= 1e-6 * max(1, ||rot_dt||)`; otherwise `RangeError('FMI rotation derivative must be tangent to the unit quaternion')` is thrown. World angular velocity is `2 * pure.slice(1)` in rad/s — the exact inverse of `chronoFmiFrameValues`'s `q_dot = 0.5 * ([0, w] * q)`.
- Always returns three-dimensional `position`, `linearVelocity`, and `angularVelocity`, and a 4-component normalized scalar-first unit quaternion `rotation` (`[cos(theta/2), sin(theta/2) * axis]` in radians) with sign preserved.
- Validation errors: `TypeError('invalid FMI field name')` for an invalid `name`, `RangeError('non-finite FMI frame component')` when a custom reader returns a missing, `NaN` or `±Infinity` value (an FMI session's `real` throws first, with `RangeError('unknown FMI variable <name>')` or `RangeError('non-finite FMI output <name>')`), `RangeError('expected a unit FMI frame rotation')` for a non-unit quaternion, and `RangeError('FMI rotation derivative must be tangent to the unit quaternion')` for a non-tangent derivative.

### TypeScript signatures

```ts
function readChronoFmiMovingFrame(session: Pick<Fmi3Session, "real">, name: string): FmiMovingFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { chronoFmiFrameValues, exportFmi3Scenario, readChronoFmiMovingFrame, startFmi3, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a moving frame packed by `chronoFmiFrameValues`, recovering both linear velocity and angular velocity.

**In[1]:=**
```ts
const values = chronoFmiFrameValues('hub', {
  position: [1, 2, 3],
  rotation: [0.5, 0.5, 0.5, 0.5],
  linearVelocity: [4, 0, 0],
  angularVelocity: [1, 2, 3],
});
const frame = readChronoFmiMovingFrame({ real: (key) => values[key] }, 'hub');
assert.deepEqual(frame.position, [1, 2, 3]);
assert.deepEqual(frame.rotation, [0.5, 0.5, 0.5, 0.5]);
assert.deepEqual(frame.linearVelocity, [4, 0, 0]);
assert.deepEqual(frame.angularVelocity, [1, 2, 3]);
console.log(JSON.stringify(frame.linearVelocity), JSON.stringify(frame.angularVelocity));
```
**Out[1]=**
```text
[4,0,0] [1,2,3]
```

### Scope

Read a moving frame directly from an exported FMI 3 co-simulation session after applying 6 N and 9 N.m for 0.1 s to a body of mass 2 kg and inertia 3 kg.m^2.

**In[2]:=**
```ts
const model = exportFmi3Scenario(
  {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [{ id: 'load', body: { type: 'dynamic', mass: 2, inertia: [3] } }],
    instances: [{ id: 'wheel', asset: 'load' }],
  },
  { modelIdentifier: 'TestModel', ports: [{ name: 'hub', body: 'wheel', loads: true }] }
);
const session = startFmi3(model.description, model.instantiate(step));
session.advance(0.1, { 'hub.force.y': 6, 'hub.torque.z': 9 });
const frame = readChronoFmiMovingFrame(session, 'hub');
assert.ok(Math.abs(frame.linearVelocity[1] - 0.3) < 1e-12);
assert.ok(Math.abs(frame.angularVelocity[2] - 0.3) < 1e-12);
console.log(frame.linearVelocity[1].toFixed(2), frame.angularVelocity[2].toFixed(2));
```
**Out[2]=**
```text
0.30 0.30
```

### Properties and Relations

`readChronoFmiMovingFrame` is the exact inverse of `chronoFmiFrameValues`, preserving negative quaternion sign.

**In[3]:=**
```ts
const input = {
  position: [1, 2, 3],
  rotation: [-1, 0, 0, 0],
  linearVelocity: [0, 0, 0],
  angularVelocity: [0, 0, 2],
};
const packed = chronoFmiFrameValues('hub', input);
const back = readChronoFmiMovingFrame({ real: (key) => packed[key] }, 'hub');
assert.deepEqual(back, input);
console.log(JSON.stringify(back.rotation), JSON.stringify(back.angularVelocity));
```
**Out[3]=**
```text
[-1,0,0,0] [0,0,2]
```

### Possible Issues

Missing velocity keys or a quaternion derivative not tangent to the unit quaternion throws `RangeError`.

**In[4]:=**
```ts
const stationary = chronoFmiFrameValues('a', { position: [1, 2, 3], rotation: [-1, 0, 0, 0] });
const errs = [];
try {
  readChronoFmiMovingFrame({ real: (key) => stationary[key] }, 'a');
} catch (err) {
  errs.push(err.name + ': ' + err.message);
}
const bad = { ...stationary, 'a.rot_dt.e0': 1 };
try {
  readChronoFmiMovingFrame({ real: (key) => bad[key] ?? 0 }, 'a');
} catch (err) {
  errs.push(err.name + ': ' + err.message);
}
assert.deepEqual(errs, [
  'RangeError: non-finite FMI frame component',
  'RangeError: FMI rotation derivative must be tangent to the unit quaternion',
]);
console.log(errs.length, errs[1]);
```
**Out[4]=**
```text
2 RangeError: FMI rotation derivative must be tangent to the unit quaternion
```

## See Also

See [`chronoFmiFrameValues`](chronoFmiFrameValues.md) for the inverse packer, [`readChronoFmiFrame`](readChronoFmiFrame.md) for pose-only reads, and [`fmiBodyFrame`](fmiBodyFrame.md) to sample a world body.

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L139`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/frames.ts#L139)

<!-- END GENERATED -->
