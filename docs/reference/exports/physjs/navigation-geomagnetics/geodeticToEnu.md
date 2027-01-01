[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / geodeticToEnu

# geodeticToEnu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:98`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/navigation.ts#L98)

**Usage**

```ts
geodeticToEnu(reference, point)
```

`geodeticToEnu(reference, point)` returns the `[east, north, up]` displacement in metres of WGS84 position `point` measured in the local tangent frame at `reference`.

## Import

```ts
import { geodeticToEnu } from '@danielsimonjr/physjs';
```

## Details

- Both `reference` and `point` use WGS84 latitude and longitude in degrees (`|lat| <= 90`, `|lon| <= 180`) and ellipsoidal altitude in metres (`> -a * (1 - e^2)`).
- Only `latitude`, `longitude`, and `altitude` are read from `point`, so a `GnssSample` (which also carries `time` and `velocityEnu`) can be passed directly as `point`.
- Computes `referenceFrame.toEnu(pointOrigin - referenceOrigin)` in ECEF and returns a 3-element array `[east, north, up]` in metres.
- Invalid WGS84 coordinates or unknown fields on `reference` throw a `RangeError` or `TypeError`.

### TypeScript signatures

```ts
function geodeticToEnu(reference: GnssReference, point: GnssReference): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, enuToGeodetic, geodeticToEnu, readGnss } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute the ENU displacement of a point 25 m directly above the reference.

**In[1]:=**
```ts
const ref = { latitude: 30, longitude: -97, altitude: 100 };
const enu = geodeticToEnu(ref, { latitude: 30, longitude: -97, altitude: 125 });
assert.ok(Math.abs(enu[0]) < 1e-9);
assert.ok(Math.abs(enu[1]) < 1e-9);
assert.ok(Math.abs(enu[2] - 25) < 1e-9);
console.log(enu.map((v) => Number(v.toFixed(4))));
```
**Out[1]=**
```text
[0,0,25]
```

### Scope

Pass a `GnssSample` directly as `point` to recover the body's ENU position `[x, -z, y]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [15, 4, -20] });
const ref = { latitude: 37.4, longitude: -122.1, altitude: 10 };
const fix = readGnss(world, { body }, ref);
const enu = geodeticToEnu(ref, fix);
assert.ok(Math.abs(enu[0] - 15) < 1e-6);
assert.ok(Math.abs(enu[1] - 20) < 1e-6);
assert.ok(Math.abs(enu[2] - 4) < 1e-6);
console.log(enu.map((v) => Number(v.toFixed(2))));
```
**Out[2]=**
```text
[15,20,4]
```

### Properties and Relations

A point identical to `reference` has `[0, 0, 0]` ENU offset, and round-tripping through `enuToGeodetic` recovers the original vector.

**In[3]:=**
```ts
const ref = { latitude: -33.86, longitude: 151.2, altitude: 50 };
const zero = geodeticToEnu(ref, ref);
const rt = geodeticToEnu(ref, enuToGeodetic(ref, [40, 60, -5]));
assert.deepEqual(zero, [0, 0, 0]);
assert.ok(Math.abs(rt[0] - 40) < 1e-6 && Math.abs(rt[1] - 60) < 1e-6 && Math.abs(rt[2] + 5) < 1e-6);
console.log(zero, rt.map((v) => Number(v.toFixed(2))));
```
**Out[3]=**
```text
[0,0,0] [40,60,-5]
```

### Possible Issues

Invalid longitude (`> 180` deg) throws a `RangeError`.

**In[4]:=**
```ts
const ref = { latitude: 0, longitude: 0, altitude: 0 };
let message = '';
try {
  geodeticToEnu(ref, { latitude: 0, longitude: 200, altitude: 0 });
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: invalid WGS84 coordinates');
console.log(message);
```
**Out[4]=**
```text
RangeError: invalid WGS84 coordinates
```

## See Also

See [`enuToGeodetic`](enuToGeodetic.md) for the inverse projection and [`readGnss`](readGnss.md) for sampling GNSS fixes from a 3-D world.

[`enuToGeodetic`](enuToGeodetic.md) · [`readGnss`](readGnss.md) · [`geomagneticField`](geomagneticField.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L98`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/navigation.ts#L98)

<!-- END GENERATED -->
