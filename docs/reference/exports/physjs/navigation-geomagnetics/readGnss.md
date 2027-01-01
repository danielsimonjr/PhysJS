[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / readGnss

# readGnss

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:111`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/navigation.ts#L111)

**Usage**

```ts
readGnss(world, mount, reference, positionErrorEnu?)
```

`readGnss(world, mount, reference, positionErrorEnu?)` samples the world position and rigid-point velocity of an antenna mounted on `mount.body` in a 3-D world and returns a WGS84 `GnssSample` anchored at `reference`.

## Import

```ts
import { readGnss } from '@danielsimonjr/physjs';
```

## Details

- World axes map to the local tangent frame at `reference` as `+X` east, `+Y` up, and `-Z` north (`enu = [x, -z, y]`). `world` must be 3-D.
- The antenna position is obtained from `instrumentPose(world, mount)` (combining body pose with `mount.offset` and `[w, x, y, z]` `mount.rotation`), mapped to ENU, optionally perturbed by `positionErrorEnu` (`[east, north, up]` in m), and converted to WGS84 `{ latitude, longitude, altitude }` (degrees, degrees, m).
- `velocityEnu` resolves the antenna's rigid-body point velocity `velocityAtPoint(world, mount.body, pose.position)` (including `omega x r` from any body spin and mount offset) through ECEF into the local `[east, north, up]` basis at the reported fix (m/s).
- Returns `{ time, latitude, longitude, altitude, velocityEnu }`. An invalid world dimension, mount, reference, or error vector throws a `RangeError` or `TypeError` (a zero-length `mount.rotation` also throws).

### TypeScript signatures

```ts
function readGnss(world: World, mount: InstrumentMount, reference: GnssReference, positionErrorEnu?: NumericInput): GnssSample
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, geodeticToEnu, readGnss } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample a moving body at the world origin (`+X` east = 3 m/s, `-Z` north = 4 m/s, `+Y` up = 1 m/s).

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 1, -4] });
const ref = { latitude: 30, longitude: -97, altitude: 100 };
const fix = readGnss(world, { body }, ref);
assert.ok(Math.abs(fix.latitude - 30) < 1e-12);
assert.ok(Math.abs(fix.altitude - 100) < 1e-9);
assert.ok(Math.abs(fix.velocityEnu[0] - 3) < 1e-12);
assert.ok(Math.abs(fix.velocityEnu[1] - 4) < 1e-12);
assert.ok(Math.abs(fix.velocityEnu[2] - 1) < 1e-12);
console.log(fix.velocityEnu.map((v) => Number(v.toFixed(2))));
```
**Out[1]=**
```text
[3,4,1]
```

### Scope

Add an optional `[east, north, up]` position error vector `[10, 0, 5]` m to the GNSS fix.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [0, 0, 0] });
const ref = { latitude: 0, longitude: 0, altitude: 0 };
const fix = readGnss(world, { body }, ref, [10, 0, 5]);
const enu = geodeticToEnu(ref, fix);
assert.ok(Math.abs(enu[0] - 10) < 1e-6);
assert.ok(Math.abs(enu[1]) < 1e-6);
assert.ok(Math.abs(enu[2] - 5) < 1e-6);
console.log(enu.map((v) => Number(v.toFixed(2))));
```
**Out[2]=**
```text
[10,0,5]
```

### Properties and Relations

A spinning body with an offset antenna includes the lever-arm tangential velocity `omega x r` in `velocityEnu`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, angularVelocity: [0, 2, 0] });
const ref = { latitude: 0, longitude: 0, altitude: 0 };
const fix = readGnss(world, { body, offset: [1, 0, 0] }, ref);
assert.ok(Math.abs(fix.velocityEnu[0]) < 1e-9);
assert.ok(Math.abs(fix.velocityEnu[1] - 2) < 1e-6);
assert.ok(Math.abs(fix.velocityEnu[2]) < 1e-9);
console.log(fix.velocityEnu.map((v) => Number(v.toFixed(2))));
```
**Out[3]=**
```text
[0,2,0]
```

### Possible Issues

Calling `readGnss` on a 2-D world throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
let message = '';
try {
  readGnss(world, { body }, { latitude: 0, longitude: 0, altitude: 0 });
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: Instruments require a 3D world');
console.log(message);
```
**Out[4]=**
```text
RangeError: Instruments require a 3D world
```

## See Also

See [`enuToGeodetic`](enuToGeodetic.md) and [`geodeticToEnu`](geodeticToEnu.md) for standalone WGS84 conversions, and [`createSensorManager`](../acquisition/createSensorManager.md) for clocked noisy GNSS streams.

[`enuToGeodetic`](enuToGeodetic.md) · [`geodeticToEnu`](geodeticToEnu.md) · [`instrumentPose`](../instruments-sensors/instrumentPose.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L111`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/navigation.ts#L111)

<!-- END GENERATED -->
