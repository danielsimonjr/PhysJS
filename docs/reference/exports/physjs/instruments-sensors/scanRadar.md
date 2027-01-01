[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / scanRadar

# scanRadar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:245`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/instruments.ts#L245)

**Usage**

```ts
scanRadar(world, mount, options)
```

`scanRadar(world, mount, options)` casts a 3-D scan grid from `mount` and augments each hit with target relative velocity, radial range rate, and monostatic Doppler frequency shift.

## Import

```ts
import { scanRadar } from '@danielsimonjr/physjs';
```

## Details

- Inherits all ray geometry, filtering, and validation rules from `scanLidar` (3-D world, `+Z` forward, `+Y` up, `+X` right, `[w, x, y, z]` mount rotation, azimuths/elevations in radians, `minRange <= maxRange`, blind-zone occlusion, host-body and sensor exclusion).
- `options.carrierHz` is required and must be a positive finite transmit frequency in Hz; non-positive or non-finite numbers throw a `RangeError`, and a missing or non-number value throws a `TypeError`.
- For each detected hit, `relativeVelocity` is `(targetPointVelocity - receiverVelocity)` expressed in instrument axes (m/s), and `radialVelocity = dot(direction, relativeVelocity)` (m/s, positive for recession, negative for approach).
- `dopplerHz = (-2 * radialVelocity / c) * carrierHz` using the SI speed of light `c = 299792458` m/s, so approaching targets produce a positive Doppler shift.
- Non-finite Doppler shifts throw a `RangeError`.

### TypeScript signatures

```ts
function scanRadar(world: World, mount: InstrumentMount, options: RadarOptions): ScanFrame<RadarReturn>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, scanRadar } from '@danielsimonjr/physjs';
```

### Basic Examples

Detect an approaching sphere moving at `-10` m/s along `+Z` with a 77 GHz carrier (`dopplerHz > 0`).

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'static' });
const target = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0, 10], linearVelocity: [0, 0, -10] });
addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const frame = scanRadar(world, { body: host }, { azimuths: [0], maxRange: 50, carrierHz: 77e9 });
const hit = frame.returns[0];
const expectedDoppler = (-2 * -10 / 299792458) * 77e9;
assert.ok(Math.abs(hit.range - 9) < 1e-12);
assert.ok(Math.abs(hit.radialVelocity + 10) < 1e-12);
assert.ok(Math.abs(hit.dopplerHz - expectedDoppler) < 1e-6);
console.log(hit.range, hit.radialVelocity, hit.dopplerHz.toFixed(2));
```
**Out[1]=**
```text
9 -10 5136.89
```

### Scope

Measure zero Doppler shift when the host and target move at the same velocity.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [0, 0, 15] });
const target = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0, 8], linearVelocity: [0, 0, 15] });
addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const frame = scanRadar(world, { body: host }, { azimuths: [0], maxRange: 20, carrierHz: 24e9 });
const hit = frame.returns[0];
assert.equal(hit.radialVelocity, 0);
assert.equal(hit.dopplerHz === 0, true);
console.log(hit.radialVelocity, hit.dopplerHz === 0);
```
**Out[2]=**
```text
0 true
```

### Properties and Relations

Purely transverse motion perpendicular to the beam produces `radialVelocity = 0` and `dopplerHz = 0` while preserving `relativeVelocity`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'static' });
const target = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0, 6], linearVelocity: [5, 0, 0] });
addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const frame = scanRadar(world, { body: host }, { azimuths: [0], maxRange: 20, carrierHz: 77e9 });
const hit = frame.returns[0];
assert.deepEqual(hit.relativeVelocity, [5, 0, 0]);
assert.equal(hit.radialVelocity, 0);
assert.equal(hit.dopplerHz === 0, true);
console.log(hit.relativeVelocity, hit.dopplerHz === 0);
```
**Out[3]=**
```text
[5,0,0] true
```

### Possible Issues

A non-positive `carrierHz` throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'static' });
let message = '';
try {
  scanRadar(world, { body: host }, { azimuths: [0], maxRange: 10, carrierHz: 0 });
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message.split(';')[0], 'RangeError: carrierHz must be a finite number > 0');
console.log(message.split(';')[0]);
```
**Out[4]=**
```text
RangeError: carrierHz must be a finite number > 0
```

## See Also

See [`scanLidar`](scanLidar.md) for range-only ray scans, [`captureDepth`](captureDepth.md) for depth images, and [`createSensorManager`](../acquisition/createSensorManager.md) for noisy clocked radar.

[`scanLidar`](scanLidar.md) · [`captureDepth`](captureDepth.md) · [`instrumentPose`](instrumentPose.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L245`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/instruments.ts#L245)

<!-- END GENERATED -->
