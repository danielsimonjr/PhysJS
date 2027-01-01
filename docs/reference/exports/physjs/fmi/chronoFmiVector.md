[PhysJS Reference](../../index.md) / [FMI](index.md) / chronoFmiVector

# chronoFmiVector

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/frames.ts#L39)

**Usage**

```ts
chronoFmiVector(name)
```

`chronoFmiVector(name)` returns the three scalar FMI variable names `['<name>.x', '<name>.y', '<name>.z']` for a Chrono `ChVector3d` port.

## Import

```ts
import { chronoFmiVector } from '@danielsimonjr/physjs';
```

## Details

- Returns a fresh three-element string array `[name + '.x', name + '.y', name + '.z']` in that order. The prefix `name` is used verbatim without trimming whitespace or checking units.
- `name` must be a non-empty, non-whitespace string containing no NUL character (`'\0'`); otherwise a `TypeError` (`'invalid FMI field name'`) is thrown.
- Always returns three component names regardless of world dimension. When exporting a 2-D scenario, `exportFmi3Scenario` slices the first two entries for `.force` (`x`, `y`) and keeps only the third entry (`.z`) for `.torque`.
- Companions: `chronoFmiQuaternion(name)` produces the four scalar-first quaternion names `.e0`–`.e3`; `chronoFmiFrameValues(name, frame)` packs `.pos` and `.pos_dt` under these keys; `readChronoFmiFrame` and `readChronoFmiMovingFrame` read them back through `session.real`.

### TypeScript signatures

```ts
function chronoFmiVector(name: string): string[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { chronoFmiFrameValues, chronoFmiQuaternion, chronoFmiVector } from '@danielsimonjr/physjs';
```

### Basic Examples

Build the three scalar variable names for a force port.

**In[1]:=**
```ts
const force = chronoFmiVector('wheel.force');
assert.deepEqual(force, ['wheel.force.x', 'wheel.force.y', 'wheel.force.z']);
assert.equal(force.length, 3);
console.log(JSON.stringify(force));
```
**Out[1]=**
```text
["wheel.force.x","wheel.force.y","wheel.force.z"]
```

### Scope

Three component names are always returned; a 2-D force port takes the first two entries and a quaternion port has four scalar-first entries.

**In[2]:=**
```ts
const force2d = chronoFmiVector('body.force').slice(0, 2);
const rot = chronoFmiQuaternion('body.rot');
assert.deepEqual(force2d, ['body.force.x', 'body.force.y']);
assert.equal(force2d.length, 2);
assert.equal(rot.length, 4);
console.log(JSON.stringify(force2d), rot.length);
```
**Out[2]=**
```text
["body.force.x","body.force.y"] 4
```

### Properties and Relations

`chronoFmiFrameValues` stores position and linear velocity under the exact keys returned by `chronoFmiVector` for `<name>.pos` and `<name>.pos_dt`.

**In[3]:=**
```ts
const values = chronoFmiFrameValues('a', {
  position: [1, 2, 3],
  rotation: [1, 0, 0, 0],
  linearVelocity: [0.5, 0, 0],
  angularVelocity: [0, 0, 2],
});
const pos = chronoFmiVector('a.pos').map((key) => values[key]);
const vel = chronoFmiVector('a.pos_dt').map((key) => values[key]);
assert.deepEqual(pos, [1, 2, 3]);
assert.deepEqual(vel, [0.5, 0, 0]);
console.log(JSON.stringify([pos, vel]));
```
**Out[3]=**
```text
[[1,2,3],[0.5,0,0]]
```

### Possible Issues

An empty string, whitespace-only string, or string containing a NUL byte throws `TypeError: invalid FMI field name`.

**In[4]:=**
```ts
const errors = [];
for (const bad of ['', '   ', 'load\u0000x']) {
  try {
    chronoFmiVector(bad);
  } catch (err) {
    errors.push(err.name + ': ' + err.message);
  }
}
assert.deepEqual(errors, [
  'TypeError: invalid FMI field name',
  'TypeError: invalid FMI field name',
  'TypeError: invalid FMI field name',
]);
console.log(errors.length, errors[0]);
```
**Out[4]=**
```text
3 TypeError: invalid FMI field name
```

## See Also

See [`chronoFmiQuaternion`](chronoFmiQuaternion.md) for four-component quaternion port names, [`chronoFmiFrameValues`](chronoFmiFrameValues.md) for packing frame scalars, and [`fmiBodyFrame`](fmiBodyFrame.md), [`readChronoFmiFrame`](readChronoFmiFrame.md), and [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) for sampling and reading Chrono frames.

[`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md) · [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/frames.ts#L39)

<!-- END GENERATED -->
