[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / readGeomagneticField

# readGeomagneticField

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/geomagnetic.ts:147`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/geomagnetic.ts#L147)

**Usage**

```ts
readGeomagneticField(world, mount, source)
```

`readGeomagneticField(world, mount, source)` evaluates Earth's position-dependent magnetic field at the world pose of `mount`, rotates it through ECEF into the world tangent frame and then into instrument axes, and returns `{ time, magneticField }`.

## Import

```ts
import { readGeomagneticField } from '@danielsimonjr/physjs';
```

## Details

- `world` must be a 3-D world (`world.dims === 3`), where `+X` is east, `+Y` is up, and `-Z` is north.
- `source` must be `{ reference, model }` (exact keys; unknown keys throw a `TypeError`), with `reference` a WGS84 `GnssReference` and `model` either `{ type: 'wmm2025', decimalYear }` or `{ type: 'dipole' }`.
- When the instrument world position is exactly `[0, 0, 0]`, `source.reference` is passed directly to `geomagneticField` (preserving exact altitude/epoch bounds). At nonzero positions, `[x, y, z]` is mapped to ENU `[x, -z, y]` and converted to WGS84 via `enuToGeodetic`.
- The local NED field is transformed to ECEF, projected into the reference ENU frame, mapped to world axes `[east, up, -north]`, and rotated into instrument axes via `directionToLocal(pose, ...)` using the composed `[w, x, y, z]` mount quaternion (half-angle convention).
- Returns `{ time: world.time, magneticField }` with components in tesla.

### TypeScript signatures

```ts
function readGeomagneticField(world: World, mount: InstrumentMount, source: GeographicMagneticField): MagnetometerSample
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, geomagneticField, readGeomagneticField } from '@danielsimonjr/physjs';
```

### Basic Examples

At the world origin with identity orientation, `magneticField` equals `[east, -down, -north]` from `geomagneticField`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const reference = { latitude: 30, longitude: -97, altitude: 100 };
const model = { type: 'wmm2025', decimalYear: 2025.0 };
const sample = readGeomagneticField(world, { body }, { reference, model });
const el = geomagneticField(reference, model);
assert.ok(Math.abs(sample.magneticField[0] - el.east) < 1e-18);
assert.ok(Math.abs(sample.magneticField[1] + el.down) < 1e-18);
assert.ok(Math.abs(sample.magneticField[2] + el.north) < 1e-18);
console.log(sample.magneticField.map((v) => Number((v * 1e6).toFixed(2))));
```
**Out[1]=**
```text
[1.18,-39.45,-24.14]
```

### Scope

Rotate the sensor by `+pi` rad about `+Y` (`[0, 0, 1, 0]`) so east (`+X`) and north (`-Z`) flip sign while up (`+Y`) is unchanged.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', rotation: [0, 0, 1, 0] });
const reference = { latitude: 0, longitude: 0, altitude: 0 };
const model = { type: 'dipole' };
const sample = readGeomagneticField(world, { body }, { reference, model });
const el = geomagneticField(reference, model);
assert.ok(Math.abs(sample.magneticField[0] + el.east) < 1e-18);
assert.ok(Math.abs(sample.magneticField[1] + el.down) < 1e-18);
assert.ok(Math.abs(sample.magneticField[2] - el.north) < 1e-18);
console.log(sample.magneticField.map((v) => Number((v * 1e6).toFixed(2))));
```
**Out[2]=**
```text
[-1.48,-9.91,30.06]
```

### Properties and Relations

Increasing altitude reduces dipole field magnitude by the inverse-cube factor `(6371000 / (6371000 + h))^3`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static', position: [0, 0, 0] });
const aloft = addBody(world, { type: 'static', position: [0, 100000, 0] });
const source = { reference: { latitude: 0, longitude: 0, altitude: 0 }, model: { type: 'dipole' } };
const b0 = Math.hypot(...readGeomagneticField(world, { body: ground }, source).magneticField);
const b1 = Math.hypot(...readGeomagneticField(world, { body: aloft }, source).magneticField);
const ratio = (6371000 / 6471000) ** 3;
assert.ok(Math.abs(b1 / b0 - ratio) < 1e-9);
console.log((b1 / b0).toFixed(6));
```
**Out[3]=**
```text
0.954352
```

### Possible Issues

Passing an unknown field on `source` throws a `TypeError`, and an out-of-range WMM2025 year throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const ref = { latitude: 0, longitude: 0, altitude: 0 };
let e1 = '';
try {
  readGeomagneticField(world, { body }, { reference: ref, model: { type: 'dipole' }, extra: 1 });
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  readGeomagneticField(world, { body }, { reference: ref, model: { type: 'wmm2025', decimalYear: 2024 } });
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.ok(e1.startsWith('TypeError: geographic field has no field "extra"'));
assert.equal(e2, 'RangeError: outside WMM2025 date or height interval');
console.log(e1.split(';')[0]);
console.log(e2);
```
**Out[4]=**
```text
TypeError: geographic field has no field "extra"
RangeError: outside WMM2025 date or height interval
```

## See Also

See [`geomagneticField`](geomagneticField.md) for standalone NED evaluation, [`readMagnetometer`](readMagnetometer.md) for uniform world fields, and [`createSensorManager`](../acquisition/createSensorManager.md) for clocked magnetometer streams.

[`geomagneticField`](geomagneticField.md) · [`readMagnetometer`](readMagnetometer.md) · [`enuToGeodetic`](enuToGeodetic.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/geomagnetic.ts#L147`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/geomagnetic.ts#L147)

<!-- END GENERATED -->
