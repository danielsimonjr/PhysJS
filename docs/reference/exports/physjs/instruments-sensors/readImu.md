[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / readImu

# readImu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:97`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/instruments.ts#L97)

**Usage**

```ts
readImu(imu)
```

`readImu(imu)` computes the average rigid-body specific force (m/s²) and current angular velocity (rad/s) in instrument axes over the elapsed interval since the previous sample, updates `imu` in place, and returns an `ImuSample`.

## Import

```ts
import { readImu } from '@danielsimonjr/physjs';
```

## Details

- Requires `interval = imu.world.time - imu.time > 0` (finite positive); calling `readImu` without advancing `world.time` throws a `RangeError`.
- Average centre-of-mass linear acceleration `a = (v - prevV) / interval` and angular acceleration `alpha = (w - prevW) / interval` are combined with the current lever arm `r` (body offset rotated into world axes) as `a + alpha x r + w x (w x r)`.
- Specific force is `(a + lever) - world.gravity`, transformed into instrument axes using the conjugate of the composed instrument-to-world `[w, x, y, z]` quaternion. `gyroscope` is the current angular velocity `w` transformed into instrument axes (rad/s).
- A free-falling body with zero offset reads `[0, 0, 0]` m/s²; a stationary body under `[0, -g, 0]` gravity with identity orientation reads `[0, +g, 0]` m/s².
- Mutates `imu.time`, `imu.velocity`, and `imu.spin` to the current world state and returns `{ time, interval, accelerometer, gyroscope }`.

### TypeScript signatures

```ts
function readImu(imu: Imu): ImuSample
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createImu, createWorld, readImu, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A stationary body in `[0, -9.81, 0]` m/s² gravity measures `[0, 9.81, 0]` m/s² specific force.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const body = addBody(world, { type: 'static' });
const imu = createImu(world, { body });
step(world, 0.1);
const s = readImu(imu);
assert.ok(Math.abs(s.interval - 0.1) < 1e-12);
assert.ok(Math.abs(s.accelerometer[1] - 9.81) < 1e-12);
assert.ok(Math.abs(s.accelerometer[0]) < 1e-12 && Math.abs(s.accelerometer[2]) < 1e-12);
assert.deepEqual(s.gyroscope, [0, 0, 0]);
console.log(s.accelerometer.map((v) => Number(v.toFixed(2))), s.gyroscope);
```
**Out[1]=**
```text
[0,9.81,0] [0,0,0]
```

### Scope

An IMU mounted 2 m along body `+X` on a body spinning at `3` rad/s about `+Z` measures centripetal acceleration `w x (w x r) = [-18, 0, 0]` m/s² in instrument axes.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, angularVelocity: [0, 0, 3] });
const imu = createImu(world, { body, offset: [2, 0, 0] });
step(world, 0.01);
const s = readImu(imu);
assert.ok(Math.abs(s.accelerometer[0] + 18) < 1e-9);
assert.ok(Math.abs(s.accelerometer[1]) < 1e-9 && Math.abs(s.accelerometer[2]) < 1e-9);
assert.ok(Math.abs(s.gyroscope[2] - 3) < 1e-12);
console.log(s.accelerometer.map((v) => Number(v.toFixed(2))), s.gyroscope[2]);
```
**Out[2]=**
```text
[-18,0,0] 3
```

### Properties and Relations

A dynamic body in pure free fall with zero mount offset measures zero specific force.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const imu = createImu(world, { body });
step(world, 0.1);
const s = readImu(imu);
assert.ok(s.accelerometer.every((v) => Math.abs(v) < 1e-12));
console.log(s.accelerometer.map((v) => Number(v.toFixed(6))));
```
**Out[3]=**
```text
[0,0,0]
```

### Possible Issues

Calling `readImu` twice at the same simulation timestamp throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const imu = createImu(world, { body });
let message = '';
try {
  readImu(imu);
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message.split(';')[0], 'RangeError: elapsed simulation time must be a finite number > 0');
console.log(message.split(';')[0]);
```
**Out[4]=**
```text
RangeError: elapsed simulation time must be a finite number > 0
```

## See Also

See [`createImu`](createImu.md) to seed the IMU state, [`instrumentPose`](instrumentPose.md) for mount frames, and [`createSensorManager`](../acquisition/createSensorManager.md) for clocked acquisition with noise.

[`createImu`](createImu.md) · [`instrumentPose`](instrumentPose.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L97`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/instruments.ts#L97)

<!-- END GENERATED -->
