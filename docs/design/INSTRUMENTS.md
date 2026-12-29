# Ideal 3D instruments

A mount follows one rigid body. Its optional `offset` is the sensor origin in body coordinates in metres. Its optional `rotation` is a quaternion [w, x, y, z] from sensor axes to body axes. The default is an identity mount at the body origin. In the sensor frame +Z points forward, +X right and +Y up.

```ts
import { createImu, readImu, scanLidar, scanRadar, captureDepth, step } from '@danielsimonjr/physjs';

// chassis is a body handle in a 3D world.
const mount = { body: chassis, offset: [0, 0.8, 1] };
const imu = createImu(world, mount);
const beams = { azimuths: [-0.1, 0, 0.1], elevations: [-0.02, 0.02], maxRange: 80 };
step(world, 1 / 120);
const inertial = readImu(imu);
const lidar = scanLidar(world, mount, beams);
const radar = scanRadar(world, mount, { ...beams, carrierHz: 77e9 });
const depth = captureDepth(world, mount, {
  width: 160, height: 120, verticalFov: Math.PI / 3, near: 0.05, far: 80,
});
```

## Sampling and units

- `createImu` records initial linear and angular velocities. Each `readImu` requires a strictly positive elapsed simulation interval and updates this history. The accelerometer reports specific force in m/s². It estimates centre acceleration and angular acceleration by velocity differences, adds tangential and centripetal acceleration at the current lever arm, subtracts world gravity and rotates into sensor axes. A supported stationary sensor reads upward acceleration. An ideal freely falling sensor at the centre of mass reads zero. The gyroscope reports current angular velocity in rad/s. Recreate the IMU when restoring a snapshot or teleporting.
- Lidar and radar fire one beam per azimuth and elevation pair, in radians. Azimuth increases from +Z toward +X. Elevation increases above the XZ plane and defaults to zero. The `returns` array is row-major, one row per elevation. Hits give body and collider handles, range in metres, position and unit normal in sensor coordinates. A miss or a range outside [minRange, maxRange] gives `undefined`. Objects in the blind zone still occlude farther geometry.
- Radar subtracts receiver point velocity from target surface velocity, accounting for rotation at both offsets. The relative velocity vector uses instrument axes. `radialVelocity` is its projection along the outbound beam in m/s, positive for recession. The low-speed monostatic Doppler shift is −2 times the range rate times the carrier frequency divided by the MathTS speed of light. A positive `dopplerHz` means approach.
- The depth camera samples square pixel centres with a centred principal point. `verticalFov` is in radians. Each `depth` value gives the optical-axis component in metres. The near and far limits apply along that same axis. Pixels run left to right, top to bottom. Missing values are Infinity in `depth` and −1 in `colliders`.

Scans and depth maps use current collision geometry and world time. They skip the mounting body, disabled colliders and trigger sensors. Optional `groups` apply collision masks. Each ray returns the nearest surface, breaking ties by collider handle. The CPU implementation caches relative transforms for the frame and tests each candidate with its PhysJS ray kernel. Work scales with the number of rays times the number of eligible colliders. The frame limit is 4,194,304 rays. Measurements are instantaneous and ideal. Noise, latency, time-of-flight motion, reflectance, multiple returns, multipath and optical distortion are outside this model.

Run `cd functions && bun test tests/instruments.test.ts` to check coordinates, gravity compensation, offset acceleration, occlusion, masks, rotational Doppler and off-axis depth.
