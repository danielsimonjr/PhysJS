[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / readMagnetometer

# readMagnetometer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/navigation.ts#L131)

**Usage**

```ts
readMagnetometer(world, mount, fieldWorld)
```

`readMagnetometer(world, mount, fieldWorld)` resolves a uniform world magnetic flux density vector `fieldWorld` (tesla) into the instrument axes of `mount` in a 3-D world and returns `{ time, magneticField }`.

## Import

```ts
import { readMagnetometer } from '@danielsimonjr/physjs';
```

## Details

- `world` must be a 3-D world (`world.dims === 3`), and `fieldWorld` must be a finite 3-vector in tesla.
- The instrument pose is computed by `instrumentPose(world, mount)` using `[w, x, y, z]` unit quaternions (half-angle convention), and `fieldWorld` is rotated into instrument coordinates via `directionToLocal(pose, fieldWorld)`.
- Translation of the body or `mount.offset` does not change `magneticField` because `fieldWorld` is uniform.
- Returns `{ time: world.time, magneticField }` where `magneticField` is a 3-element array in tesla.

### TypeScript signatures

```ts
function readMagnetometer(world: World, mount: InstrumentMount, fieldWorld: NumericInput): MagnetometerSample
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, readMagnetometer } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a uniform world magnetic field `[0, 0, -50e-6]` T on an unrotated body.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const s = readMagnetometer(world, { body }, [0, 0, -50e-6]);
assert.deepEqual(s.magneticField, [0, 0, -50e-6]);
assert.equal(s.time, 0);
console.log(s.magneticField.map((v) => Number((v * 1e6).toFixed(1))));
```
**Out[1]=**
```text
[0,0,-50]
```

### Scope

Rotate the body by `+pi/2` rad about `+Y` (`[cos(pi/4), 0, sin(pi/4), 0]`) so world `+X` (`50 uT`) aligns with instrument `+Z`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const q = [Math.cos(Math.PI / 4), 0, Math.sin(Math.PI / 4), 0];
const body = addBody(world, { type: 'static', rotation: q });
const s = readMagnetometer(world, { body }, [50e-6, 0, 0]);
assert.ok(Math.abs(s.magneticField[0]) < 1e-18);
assert.ok(Math.abs(s.magneticField[1]) < 1e-18);
assert.ok(Math.abs(s.magneticField[2] - 50e-6) < 1e-18);
console.log(s.magneticField.map((v) => Number((v * 1e6).toFixed(1))));
```
**Out[2]=**
```text
[0,0,50]
```

### Properties and Relations

Rotating the sensor preserves the Euclidean magnitude of `magneticField`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const q = [Math.cos(0.4), Math.sin(0.4), 0, 0];
const body = addBody(world, { type: 'static', rotation: q });
const field = [12e-6, -34e-6, 20e-6];
const s = readMagnetometer(world, { body }, field);
const normIn = Math.hypot(...field);
const normOut = Math.hypot(...s.magneticField);
assert.ok(Math.abs(normOut - normIn) < 1e-18);
console.log((normOut * 1e6).toFixed(2));
```
**Out[3]=**
```text
41.23
```

### Possible Issues

Passing a non-finite field component or a 2-vector throws a `RangeError` or `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
let e1 = '';
try {
  readMagnetometer(world, { body }, [NaN, 0, 0]);
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  readMagnetometer(world, { body }, [1, 2]);
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1.split(';')[0], 'RangeError: world field[0] must be a finite number');
assert.equal(e2.split(';')[0], 'TypeError: world field must be an array of 3 numbers');
console.log(e1.split(';')[0]);
console.log(e2.split(';')[0]);
```
**Out[4]=**
```text
RangeError: world field[0] must be a finite number
TypeError: world field must be an array of 3 numbers
```

## See Also

See [`readGeomagneticField`](readGeomagneticField.md) for position-dependent Earth magnetic fields, [`geomagneticField`](geomagneticField.md), and [`instrumentPose`](../instruments-sensors/instrumentPose.md).

[`readGeomagneticField`](readGeomagneticField.md) · [`geomagneticField`](geomagneticField.md) · [`instrumentPose`](../instruments-sensors/instrumentPose.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/navigation.ts#L131)

<!-- END GENERATED -->
