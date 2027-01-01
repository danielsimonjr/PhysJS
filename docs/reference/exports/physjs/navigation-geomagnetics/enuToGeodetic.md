[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / enuToGeodetic

# enuToGeodetic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/navigation.ts#L92)

**Usage**

```ts
enuToGeodetic(reference, enu)
```

`enuToGeodetic(reference, enu)` converts a local `[east, north, up]` displacement in metres on the WGS84 tangent plane at `reference` into a `{ latitude, longitude, altitude }` geodetic fix (degrees, degrees, metres).

## Import

```ts
import { enuToGeodetic } from '@danielsimonjr/physjs';
```

## Details

- `reference` must be a valid `GnssReference` (`{ latitude, longitude, altitude }` with `|latitude| <= 90` deg, `|longitude| <= 180` deg, and `altitude > -a * (1 - e^2)` m on WGS84 where `a = 6378137` m and `f = 1 / 298.257223563`). Unknown keys throw a `TypeError`; out-of-range values throw a `RangeError`.
- `enu` is a finite 3-vector `[east, north, up]` in metres.
- The displacement is mapped to ECEF via the reference tangent basis, added to the reference ECEF origin, and inverted to geodetic latitude/longitude/altitude by fixed-point iteration to `1e-15` rad.
- On the polar axis (distance from the axis `< 1e-9` m), `reference.longitude` is preserved. Points within `a * e^2` of Earth's centre throw a `RangeError`.

### TypeScript signatures

```ts
function enuToGeodetic(reference: GnssReference, enu: NumericInput): GnssReference
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { enuToGeodetic, geodeticToEnu } from '@danielsimonjr/physjs';
```

### Basic Examples

A zero ENU offset returns the reference coordinates unchanged, and a 100 m upward offset increases altitude by 100 m.

**In[1]:=**
```ts
const ref = { latitude: 30, longitude: -97, altitude: 150 };
const same = enuToGeodetic(ref, [0, 0, 0]);
const higher = enuToGeodetic(ref, [0, 0, 100]);
assert.ok(Math.abs(same.latitude - 30) < 1e-12);
assert.ok(Math.abs(same.longitude + 97) < 1e-12);
assert.ok(Math.abs(same.altitude - 150) < 1e-6);
assert.ok(Math.abs(higher.altitude - 250) < 1e-9);
console.log(same.latitude.toFixed(1), higher.altitude.toFixed(1));
```
**Out[1]=**
```text
30.0 250.0
```

### Scope

Moving north from the equator increases latitude while keeping longitude at `0` degrees.

**In[2]:=**
```ts
const ref = { latitude: 0, longitude: 0, altitude: 0 };
const fix = enuToGeodetic(ref, [0, 110574, 0]);
assert.ok(Math.abs(fix.latitude - 1) < 0.002);
assert.equal(fix.longitude, 0);
assert.ok(fix.altitude > 0);
console.log(fix.latitude.toFixed(3), fix.longitude);
```
**Out[2]=**
```text
1.000 0
```

### Properties and Relations

`geodeticToEnu` is the inverse of `enuToGeodetic` on the same reference frame.

**In[3]:=**
```ts
const ref = { latitude: 45, longitude: 10, altitude: 200 };
const enu = [120, -85, 12.5];
const back = geodeticToEnu(ref, enuToGeodetic(ref, enu));
for (let i = 0; i < 3; i++) assert.ok(Math.abs(back[i] - enu[i]) < 1e-6);
console.log(back.map((v) => Number(v.toFixed(2))));
```
**Out[3]=**
```text
[120,-85,12.5]
```

### Possible Issues

An out-of-range latitude or an ENU offset landing near Earth's centre throws a `RangeError`.

**In[4]:=**
```ts
let e1 = '';
try {
  enuToGeodetic({ latitude: 95, longitude: 0, altitude: 0 }, [0, 0, 0]);
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  enuToGeodetic({ latitude: 0, longitude: 0, altitude: 0 }, [0, 0, -6378137]);
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: invalid WGS84 coordinates');
assert.equal(e2, 'RangeError: ambiguous fix near Earth centre');
console.log(e1);
console.log(e2);
```
**Out[4]=**
```text
RangeError: invalid WGS84 coordinates
RangeError: ambiguous fix near Earth centre
```

## See Also

See [`geodeticToEnu`](geodeticToEnu.md) for the inverse projection and [`readGnss`](readGnss.md) for world-to-WGS84 GNSS sampling.

[`geodeticToEnu`](geodeticToEnu.md) · [`readGnss`](readGnss.md) · [`geomagneticField`](geomagneticField.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/navigation.ts#L92)

<!-- END GENERATED -->
