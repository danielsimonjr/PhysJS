[PhysJS Reference](../../index.md) / [FMI](index.md) / chronoFmiQuaternion

# chronoFmiQuaternion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/frames.ts#L43)

**Usage**

```ts
chronoFmiQuaternion(name)
```

`chronoFmiQuaternion(name)` returns the four scalar FMI variable names `['<name>.e0', '<name>.e1', '<name>.e2', '<name>.e3']` for a Chrono `ChQuaternion` port in scalar-first order.

## Import

```ts
import { chronoFmiQuaternion } from '@danielsimonjr/physjs';
```

## Details

- Returns a fresh four-element array `[name + '.e0', name + '.e1', name + '.e2', name + '.e3']`, matching PhysJS's scalar-first unit quaternion `[w, x, y, z]` (`[cos(theta/2), sin(theta/2) * axis]` in radians) where `e0` is the scalar part and `e1`, `e2`, `e3` are the vector components.
- The quaternion port `<name>.rot` is dimensionless; the paired parent-space quaternion derivative port `<name>.rot_dt` uses the same `.e0`–`.e3` suffixes with units `1/s`.
- `name` is validated verbatim without trimming: a non-string, empty or whitespace-only string, or string containing `'\0'` throws `TypeError('invalid FMI field name')`.
- Performs string construction only and does not validate unit norm; `chronoFmiFrameValues`, `readChronoFmiFrame`, and `readChronoFmiMovingFrame` enforce the unit-norm check on numeric quaternion values.

### TypeScript signatures

```ts
function chronoFmiQuaternion(name: string): string[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { chronoFmiFrameValues, chronoFmiQuaternion, chronoFmiVector } from '@danielsimonjr/physjs';
```

### Basic Examples

Generate the four scalar-first variable names for a rotation port.

**In[1]:=**
```ts
const keys = chronoFmiQuaternion('hub.rot');
assert.deepEqual(keys, ['hub.rot.e0', 'hub.rot.e1', 'hub.rot.e2', 'hub.rot.e3']);
assert.equal(keys.length, 4);
console.log(JSON.stringify(keys));
```
**Out[1]=**
```text
["hub.rot.e0","hub.rot.e1","hub.rot.e2","hub.rot.e3"]
```

### Scope

Read back the packed rotation values from `chronoFmiFrameValues` using the generated `.rot` keys.

**In[2]:=**
```ts
const values = chronoFmiFrameValues('hub', {
  position: [1, 2, 3],
  rotation: [0, 1, 0, 0],
});
const q = chronoFmiQuaternion('hub.rot').map((key) => values[key]);
assert.deepEqual(q, [0, 1, 0, 0]);
console.log(JSON.stringify(q));
```
**Out[2]=**
```text
[0,1,0,0]
```

### Properties and Relations

The same `.e0`–`.e3` suffixes key `<name>.rot_dt`: for identity rotation and `angularVelocity = [0, 0, 2]` rad/s, `q_dot = 0.5 * ([0, w] * q) = [0, 0, 0, 1]`.

**In[3]:=**
```ts
const values = chronoFmiFrameValues('hub', {
  position: [0, 0, 0],
  rotation: [1, 0, 0, 0],
  linearVelocity: [0, 0, 0],
  angularVelocity: [0, 0, 2],
});
const posKeys = chronoFmiVector('hub.pos');
const rotDt = chronoFmiQuaternion('hub.rot_dt').map((key) => values[key]);
assert.equal(posKeys.length, 3);
assert.deepEqual(rotDt, [0, 0, 0, 1]);
console.log(posKeys.length, JSON.stringify(rotDt));
```
**Out[3]=**
```text
3 [0,0,0,1]
```

### Possible Issues

A whitespace-only name or a name containing a NUL byte throws `TypeError: invalid FMI field name`.

**In[4]:=**
```ts
const errors = [];
for (const bad of ['   ', 'hub\0.rot']) {
  try {
    chronoFmiQuaternion(bad);
  } catch (err) {
    errors.push(err.name + ': ' + err.message);
  }
}
assert.deepEqual(errors, [
  'TypeError: invalid FMI field name',
  'TypeError: invalid FMI field name',
]);
console.log(errors.length, errors[0]);
```
**Out[4]=**
```text
2 TypeError: invalid FMI field name
```

## See Also

See [`chronoFmiVector`](chronoFmiVector.md) for `.x`/`.y`/`.z` vector port names, [`chronoFmiFrameValues`](chronoFmiFrameValues.md) for packing Chrono frames, and [`readChronoFmiFrame`](readChronoFmiFrame.md) and [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) for reading them back.

[`chronoFmiVector`](chronoFmiVector.md) · [`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md) · [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) · [`fmiBodyFrame`](fmiBodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/frames.ts#L43)

<!-- END GENERATED -->
