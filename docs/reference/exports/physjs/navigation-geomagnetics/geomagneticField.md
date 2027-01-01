[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / geomagneticField

# geomagneticField

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/geomagnetic.ts:76`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/geomagnetic.ts#L76)

**Usage**

```ts
geomagneticField(point, model)
```

`geomagneticField(point, model)` evaluates Earth's main magnetic field in local north-east-down (NED) coordinates at WGS84 position `point` using either the `wmm2025` spherical harmonic model or the tilted `dipole` model.

## Import

```ts
import { geomagneticField } from '@danielsimonjr/physjs';
```

## Details

- `point` provides WGS84 `{ latitude, longitude, altitude }` (degrees, degrees, m above ellipsoid). Extra fields (such as on a `GnssSample`) are ignored because only those three properties are extracted before validation.
- `model` is `{ type: 'wmm2025', decimalYear }` or `{ type: 'dipole' }`. Unknown fields throw a `TypeError`; an unknown `type` throws a `RangeError`.
- For `'wmm2025'`, `decimalYear` must lie in `[2025, 2030]` and `altitude` in `[-1000, 850000]` m; outside either interval throws a `RangeError`. The model sums Schmidt-normalized spherical harmonics to degree 12 with secular variation and converts geocentric components to geodetic NED.
- For `'dipole'`, the tilted dipole pole is at `80.65° N, 72.68° W` with reference strength `30.5e-6` T scaled by `(6371000 / (6371000 + altitude))^3`. It reproduces the angular convention of the Chrono 10 filter: at latitude `+90` or `-90`, `down` and `total` vary with `longitude`. Where its bearing has no real solution it throws a `RangeError`.
- Returns `MagneticElements`: `{ north, east, down, horizontal, total, declination, inclination }`, with flux densities in tesla, `declination` in degrees (positive east of true north), and `inclination` in degrees (positive downwards).

### TypeScript signatures

```ts
function geomagneticField(point: GnssReference, model: MagneticModel): MagneticElements
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { geomagneticField } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate WMM2025 at epoch 2025.0 over the equator (`0° N, 0° E, 0 m`) and verify total intensity and component consistency.

**In[1]:=**
```ts
const el = geomagneticField({ latitude: 0, longitude: 0, altitude: 0 }, { type: 'wmm2025', decimalYear: 2025.0 });
const norm = Math.hypot(el.north, el.east, el.down);
assert.ok(Math.abs(el.total - norm) < 1e-18);
assert.ok(el.total > 20e-6 && el.total < 45e-6);
assert.ok(el.north > 0);
assert.equal((el.total * 1e6).toFixed(2), '31.84');
assert.equal(el.declination.toFixed(2), '-4.02');
assert.equal(el.inclination.toFixed(2), '-30.19');
console.log((el.total * 1e6).toFixed(2), el.declination.toFixed(2), el.inclination.toFixed(2));
```
**Out[1]=**
```text
31.84 -4.02 -30.19
```

### Scope

Evaluate the tilted `'dipole'` model at the geomagnetic pole (`80.65° N, -72.68° E, 0 m`), where the field is purely downward (`61.0 uT`, inclination `+90°`).

**In[2]:=**
```ts
const el = geomagneticField({ latitude: 80.65, longitude: -72.68, altitude: 0 }, { type: 'dipole' });
assert.ok(Math.abs(el.down - 61e-6) < 1e-9);
assert.ok(Math.abs(el.horizontal) < 1e-9);
assert.ok(Math.abs(el.inclination - 90) < 1e-6);
console.log((el.down * 1e6).toFixed(1), el.inclination.toFixed(1));
```
**Out[2]=**
```text
61.0 90.0
```

### Properties and Relations

For any point, `horizontal = hypot(north, east)`, `total = hypot(horizontal, down)`, `declination = atan2(east, north)` deg, and `inclination = atan2(down, horizontal)` deg.

**In[3]:=**
```ts
const el = geomagneticField({ latitude: 40, longitude: -105, altitude: 1600 }, { type: 'wmm2025', decimalYear: 2026.5 });
const h = Math.hypot(el.north, el.east);
const t = Math.hypot(h, el.down);
const dec = (Math.atan2(el.east, el.north) * 180) / Math.PI;
const inc = (Math.atan2(el.down, h) * 180) / Math.PI;
assert.ok(Math.abs(el.horizontal - h) < 1e-18);
assert.ok(Math.abs(el.total - t) < 1e-18);
assert.ok(Math.abs(el.declination - dec) < 1e-12);
assert.ok(Math.abs(el.inclination - inc) < 1e-12);
assert.equal((el.total * 1e6).toFixed(2), '51.13');
assert.equal(el.inclination.toFixed(2), '66.06');
console.log((el.total * 1e6).toFixed(2), el.inclination.toFixed(2));
```
**Out[3]=**
```text
51.13 66.06
```

### Possible Issues

A WMM2025 date outside `[2025, 2030]` or altitude outside `[-1000, 850000]` m throws a `RangeError`.

**In[4]:=**
```ts
let e1 = '';
try {
  geomagneticField({ latitude: 0, longitude: 0, altitude: 0 }, { type: 'wmm2025', decimalYear: 2031 });
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  geomagneticField({ latitude: 0, longitude: 0, altitude: 900000 }, { type: 'wmm2025', decimalYear: 2025 });
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: outside WMM2025 date or height interval');
assert.equal(e2, 'RangeError: outside WMM2025 date or height interval');
console.log(e1);
```
**Out[4]=**
```text
RangeError: outside WMM2025 date or height interval
```

## See Also

See [`readGeomagneticField`](readGeomagneticField.md) to sample Earth's field in instrument axes of a 3-D body, [`readMagnetometer`](readMagnetometer.md) for a uniform field, and [`enuToGeodetic`](enuToGeodetic.md).

[`readGeomagneticField`](readGeomagneticField.md) · [`readMagnetometer`](readMagnetometer.md) · [`enuToGeodetic`](enuToGeodetic.md) · [`readGnss`](readGnss.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/geomagnetic.ts#L76`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/geomagnetic.ts#L76)

<!-- END GENERATED -->
