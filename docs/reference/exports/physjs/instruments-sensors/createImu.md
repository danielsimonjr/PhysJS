[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / createImu

# createImu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L84)

**Usage**

```ts
createImu(world, mount)
```

`createImu(world, mount)` initializes an inertial measurement unit on `mount.body` in a 3-D world by recording the local mount pose and seeding finite-difference velocity and angular-velocity history at `world.time`.

## Import

```ts
import { createImu } from '@danielsimonjr/physjs';
```

## Details

- `world` must be a 3-D world (`world.dims === 3`), else a `RangeError` is thrown.
- `mount` accepts `{ body, offset?, rotation? }` with `offset` in body metres (default `[0, 0, 0]`) and `rotation` as a `[w, x, y, z]` unit quaternion from instrument to body coordinates (default `[1, 0, 0, 0]`, half-angle convention). Unknown mount keys throw a `TypeError`.
- Captures `world.time`, `getLinearVelocity(world, mount.body)` (m/s), and `getAngularVelocity(world, mount.body)` (rad/s) as the initial baseline for the next `readImu` call.
- Because `Imu` stores its previous velocity and timestamp in plain fields outside the world snapshot, recreate the IMU after calling `restore(world, ...)` or use `createSensorManager` with `snapshotSensors` / `restoreSensors`.

### TypeScript signatures

```ts
function createImu(world: World, mount: InstrumentMount): Imu
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createImu, createWorld, readImu, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Seed an IMU on a moving 3-D dynamic body and inspect its initial timestamp and baseline velocity.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0, 0] });
const imu = createImu(world, { body });
assert.equal(imu.time, 0);
assert.deepEqual(imu.velocity, [2, 0, 0]);
assert.deepEqual(imu.spin, [0, 0, 0]);
console.log(imu.time, imu.velocity);
```
**Out[1]=**
```text
0 [2,0,0]
```

### Scope

Mount an IMU with an offset and a `+pi/2` rad `[w, x, y, z]` rotation about `+Z`, so the `10` m/s² world `+Y` specific force reads along instrument `+X`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'static' });
const q = [Math.cos(Math.PI / 4), 0, 0, Math.sin(Math.PI / 4)];
const imu = createImu(world, { body, offset: [0, 0.5, 0], rotation: q });
step(world, 0.1);
const sample = readImu(imu);
assert.ok(Math.abs(sample.accelerometer[0] - 10) < 1e-12);
assert.ok(Math.abs(sample.accelerometer[1]) < 1e-12);
assert.ok(Math.abs(sample.accelerometer[2]) < 1e-12);
console.log(sample.accelerometer.map((v) => Number(v.toFixed(4))));
```
**Out[2]=**
```text
[10,0,0]
```

### Properties and Relations

Creating an IMU mid-simulation seeds `imu.time` from the current `world.time`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.25);
const imu = createImu(world, { body });
assert.ok(Math.abs(imu.time - 0.25) < 1e-12);
console.log(imu.time.toFixed(2));
```
**Out[3]=**
```text
0.25
```

### Possible Issues

Passing a 2-D world or an unknown mount field throws `RangeError` or `TypeError` respectively.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const b2 = addBody(w2, { type: 'dynamic', mass: 1 });
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b3 = addBody(w3, { type: 'dynamic', mass: 1 });
let e1 = '';
try {
  createImu(w2, { body: b2 });
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  createImu(w3, { body: b3, extra: 1 });
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: Instruments require a 3D world');
assert.ok(e2.startsWith('TypeError: mount has no field "extra"'));
console.log(e1);
console.log(e2.split(';')[0]);
```
**Out[4]=**
```text
RangeError: Instruments require a 3D world
TypeError: mount has no field "extra"
```

## See Also

See [`readImu`](readImu.md) to sample specific force and angular velocity, [`instrumentPose`](instrumentPose.md) for mount composition, and [`createSensorManager`](../acquisition/createSensorManager.md) for clocked noisy IMU acquisition.

[`readImu`](readImu.md) · [`instrumentPose`](instrumentPose.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L84)

<!-- END GENERATED -->
