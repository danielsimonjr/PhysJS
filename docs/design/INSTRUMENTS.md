# 3D instruments and clocked acquisition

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

Scans and depth maps use current collision geometry and world time. They skip the mounting body, disabled colliders and trigger sensors. Optional `groups` apply collision masks. Each ray returns the nearest surface, breaking ties by collider handle. The CPU implementation caches relative transforms for the frame and tests each candidate with its PhysJS ray kernel. Work scales with the number of rays times the number of eligible colliders. The frame limit is 4,194,304 rays. Direct reads are instantaneous and ideal. The acquisition manager can add noise and delay delivery. Time-of-flight motion, reflectance, multiple returns, multipath and optical distortion remain outside the model.

## GNSS and magnetic field

`readGnss(world, mount, reference)` measures the antenna at the mount origin. Set `reference` to the WGS84 coordinates of the simulation origin. Latitude and longitude are in degrees within [−90, 90] and [−180, 180]. Altitude is height above the WGS84 ellipsoid in metres. A terrain height measured from mean sea level needs a separate geoid correction.

```ts
const reference = { latitude: 43.0731, longitude: -89.4012, altitude: 264 };
const fix = readGnss(world, mount, reference);
const [east, north, up] = geodeticToEnu(reference, fix);
const recovered = enuToGeodetic(reference, [east, north, up]);
const compass = readMagnetometer(world, mount, [0, -45e-6, -20e-6]);
```

World **+X is east, +Y is up and −Z is north**. The two conversion helpers accept east, north, up (ENU) triples in metres. They use a fixed tangent frame at the reference, a WGS84 semi-major axis of 6,378,137 m and inverse flattening of 298.257223563. The conversion goes through Earth-centred, Earth-fixed Cartesian coordinates. Large horizontal translations along a tangent plane increase ellipsoidal altitude. At a pole the reference longitude defines the meridian. Positions near the centre of Earth can be ambiguous and are rejected.

A `GnssSample` includes the fix, simulation `time` and `velocityEnu` in m/s in the tangent frame at the fix. Velocity includes the rigid body's angular motion at the mount. The optional fourth argument to `readGnss` adds a position error in reference ENU metres.

### Satellite signals and WLS fix

For constellation-based navigation, use `readGnssSignal(world, mount, reference, options)` (or pass `signals` on a `'gnss'` stream in `createSensorManager`):

```ts
const constellation = createWalkerConstellation({ planes: 6, satsPerPlane: 4 });
const fix = readGnssSignal(world, mount, reference, {
  constellation,
  elevationMaskDeg: 5,
  ionosphere: { zenithDelayM: 4.0 },
  troposphere: { zenithDelayM: 2.3 },
  multipath: { sigmaM: 0.25, biasM: 0.15 },
  occlusion: { enabled: true },
});
```

- `createWalkerConstellation` generates symmetric Walker-Delta Keplerian constellations (default 24-SV GPS-like 6×4 at 55° inclination and 26,560 km semi-major axis). `propagateSatelliteEcef` solves Kepler's equation and rotates into ECEF with Earth rotation $\omega_E$. The model uses the satellite position at the reception time and omits its motion during the signal travel, which changes a pseudorange by tens of metres but not the fix.
- Each satellite above `elevationMaskDeg` is evaluated for optional 3D world raycast occlusion (ignoring the host body and trigger sensors), Sagnac correction, thin-shell ionospheric delay, altitude-scaled tropospheric delay, elevation-weighted multipath (plus optional NLOS bias when occluded), thermal pseudorange noise, and modeled $C/N_0$.
- When at least four usable satellites yield a well-conditioned geometry, Gauss-Newton WLS solves the 4-state ECEF position and receiver clock bias and reports `gdop`, `pdop`, `hdop`, `vdop`, `tdop`, `clockBiasM` and per-satellite `observations`. Fewer than four usable satellites, singular geometry, or a GDOP above 1e5 produce `fixValid: false`.

### Local magnetic interference

`readMagnetometer` and `readGeomagneticField` accept an optional fourth `interference` argument (also supported on `'magnetometer'` streams in `createSensorManager`):

- `worldAnomalies`: additive world-frame uniform crustal/storm offsets, fixed magnetic dipoles (`dipole`), and dipoles attached to moving/rotating physics bodies (`bodyDipole`) evaluated with MathTS `magneticConstant` ($\mu_0 / 4\pi$).
- `softIron` (3×3 row-major distortion matrix, flat or nested), `hardIron` (instrument-frame permanent bias in tesla), and `vehicleCurrents` (sensitivity vector $\times$ current in amperes).
- `worldMagneticAnomalyField`, `applyMagneticInterference`, and `compensateMagnetometer` expose the standalone anomaly, distortion, and calibration-inversion steps ($S^{-1}(\mathbf{B}_{\text{meas}} - \mathbf{b}_{\text{hard}})$). The inversion does not remove anomalies or current fields.

`readMagnetometer` returns `time` and `magneticField` in instrument axes, in tesla. Supply a uniform field in world axes. The example uses a 45 µT downward and 20 µT northward field.

### Geographic magnetometers

For a field that varies with position, provide the same reference used by GNSS and select a model. The [moving compass example](../../examples/geomagnetic.mjs) takes readings twice a second.

```ts
const model = { type: 'wmm2025', decimalYear: 2027.5 } as const;
const field = geomagneticField(reference, model);
const compass = readGeomagneticField(world, mount, { reference, model });
const sensors = createSensorManager(world, [
  { type: 'magnetometer', id: 'compass', mount, rateHz: 10, geomagnetic: { reference, model } },
]);
```

`geomagneticField` accepts a WGS84 position or GNSS sample. It returns `north`, `east`, `down`, `horizontal` and `total` in tesla, `declination` east of north and `inclination` below the horizon in degrees. The mounted sensor uses the physical instrument origin. It resolves that position's local field through Earth-centered Earth-fixed axes into the reference tangent plane, then into the instrument. GNSS noise does not move the magnetometer. Clocked measurements support sensor noise, drift, lag, checkpoints and the existing ROS 2 magnetic field message.

- `wmm2025` evaluates the degree-12 [World Magnetic Model](https://www.ncei.noaa.gov/products/world-magnetic-model) with secular variation. The specified decimal year stays fixed throughout acquisition. Valid years run from 2025.0 through 2030.0 and ellipsoid heights from −1,000 to 850,000 m. The model describes the Earth's main field. It excludes local interference, crustal anomalies and magnetic storms. Declination becomes unreliable near a magnetic pole.
- `{ type: 'dipole' }` follows the location-dependent angular convention, 0.305 G equatorial intensity and 6,371 km radius of the [Chrono 10 filter](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_sensor/filters/ChFilterIMUUpdate.cpp#L123-L169). PhysJS interprets the filter's three unrotated components as north, east and down. At locations where its bearing has no real solution, this model throws. Chrono's keyframe averaging, GPS approximation and rotation conventions can produce differences for moving sensors.

[Regression tests](../../functions/tests/geomagnetic.test.ts) compare six single-position evaluations of the C++ filter equations with identity rotation and noise disabled. Maximum difference was below 5 × 10⁻¹⁴ G per component. The separate WMM2025 checks use all 100 points from the [NOAA NCEI and British Geological Survey archive](https://www.ncei.noaa.gov/sites/default/files/2024-12/WMM2025COF.zip). The coefficient rows are from `WMM.COF` and the fixture contains columns 1 through 11 of `WMM2025_TestValues.txt`. Maximum differences in one run were 0.00072 nT per component and 0.005° for the published, rounded angles. These are computational comparisons only.

## Clocked acquisition

Run `bun run build` and `node examples/instruments.mjs` for a [moving receiver with three sample rates and checkpoint replay](../../examples/instruments.mjs).

```ts
import {
  createSensorManager, drainSensorPackets, getSensorStatus, step, updateSensors,
} from '@danielsimonjr/physjs';

const manager = createSensorManager(world, [
  { type: 'imu', id: 'imu', mount, rateHz: 100, lag: 0.02, capacity: 8, seed: 7,
    accelerometerNoise: { standardDeviation: 0.02, randomWalk: 0.001 } },
  { type: 'gnss', id: 'fix', mount, rateHz: 10, reference, lag: 0.05 },
  { type: 'lidar', id: 'front', mount, rateHz: 20, options: beams },
]);
for (let i = 0; i < 200; i++) {
  step(world, 0.005);
  updateSensors(manager);
  for (const p of drainSensorPackets(manager)) {
    if (p.type === 'gnss') console.log(p.sample.time, p.sample.latitude);
  }
}
console.log(getSensorStatus(manager, 'imu'));
```

Each stream has a unique `id`, a body `mount` and a positive `rateHz`. The manager copies its configuration. Call `updateSensors` after each completed world advance. It returns the number of new packets, leaves the physics state alone and commits all streams together. A failed read leaves clocks, IMU history, drift and queues unchanged.

- The first deadline is one period after creation. Deadline `sequence` is one-based. Its `scheduledTime` is the start time plus `sequence / rateHz`. Repeated updates at the same simulation time produce no duplicates.
- `sample.time` is the actual capture time. If several deadlines passed, only the latest due sample is taken. The earlier deadlines contribute to `missed`. For exact sample times use a physics step that divides every period or split steps at the earliest `nextTime`. No pose interpolation or synthetic backfill occurs.
- `availableTime` equals `sample.time + lag`. Lag defaults to zero simulation seconds. `drainSensorPackets(manager)` removes all available packets in delivery order, breaking ties by stream declaration order. Pass an ID as a second argument to drain one stream.
- Each queue retains up to `capacity` packets, default 16, including packets in transit. Overflow evicts the oldest packet. Allow room for the delay and time between drains, for example at least `1 + ceil(rateHz * lag)` if draining every update. Frame memory scales with the ray count and queue capacity.
- `getSensorStatus(manager, id)` reports `captured`, `missed`, `dropped` by eviction, `queued`, `ready` and the next deadline `nextTime`. A queued hit can still refer to a body or collider already removed from the world.

## Noise

| Stream type | Additional inputs | Optional noise fields | Units |
| --- | --- | --- | --- |
| `imu` | None | `accelerometerNoise`, `gyroscopeNoise` | m/s², rad/s in sensor axes |
| `gnss` | `reference` | `positionNoise` | m in reference ENU axes |
| `magnetometer` | `fieldWorld` or `geomagnetic` | `noise` | T in sensor axes |
| `lidar`, `radar` | `options` as in the corresponding scan | `rangeNoise` | m along each beam |
| `depth` | `options` as in `captureDepth` | `depthNoise` | m along the optical axis |

Each noise field accepts `bias` (constant), `standardDeviation` (white Gaussian per reading), and `randomWalk` (drifting bias standard deviation per √s). All default to zero. Use one number or, for vector instruments, a triple of per-axis values. At each capture the drift increases by `randomWalk * sqrt(elapsed) * Z`, where `Z` is a unit normal draw and elapsed is time since the preceding capture. The reading adds the current drift, constant bias and a separate white draw scaled by `standardDeviation`.

Each frame shares a single drifting calibration error across its beams, with independent white draws at every index. Range errors move the reported hit point along the beam. Normals and radar velocity and Doppler retain the physical hit values. Misses remain missing, zero-range hits stay at the origin, and samples outside the range or depth limits become misses.

The manager uses MathTS PCG64 with an unsigned 32-bit `seed`, defaulting to the one-based declaration index. Set distinct explicit seeds to keep independent streams stable across configuration reordering. Each channel and deadline has its own draws. The gyroscope is channel 1 and the other readings use channel 0. Repeated runs on the same runtime with the same clock history and seeds reproduce the same readings.

## Checkpoints

Save the world and manager together between operations. The manager checkpoint includes pending frames, drift, dropped and missed counts and IMU velocity history. The world checksum detects a mismatched restore. Use trusted local data and restore the world before restoring its sensors.

```ts
const physics = snapshot(world);
const acquisition = snapshotSensors(manager);
// Later, with the same dimensions and integrator
restore(world, physics);
const resumed = restoreSensors(world, acquisition);
```

## Independent checks

The [navigation tests](../../functions/tests/navigation.test.ts) use six inverse topocentric conversions from pyproj 3.7.1 with PROJ 9.6.0. They cover both hemispheres, the antimeridian, polar regions and a horizontal offset over 220 km. For a reference `lat`, `lon`, `h`, the PROJ pipeline is `+proj=pipeline +step +proj=cart +ellps=WGS84 +step +proj=topocentric +ellps=WGS84 +lat_0=lat +lon_0=lon +h_0=h`, run in the inverse direction on ENU inputs. In one local run the largest absolute differences were 1.05 × 10⁻¹² degrees latitude, 2.0 × 10⁻¹³ degrees longitude and 4.94 × 10⁻⁸ m altitude. These figures measure agreement between calculations, independent of the accuracy of any real receiver.

The [acquisition tests](../../functions/tests/acquisition.test.ts) compare three IMU readings with NumPy 2.3.5 `default_rng([7, 0, sequence, 0]).standard_normal(6)`. The first three draws drive the random walk and the remaining three the white noise. The tests also cover late sampling, lag, overflow, invalid input and exact replay of six streams. Run `cd functions && bun test tests/instruments.test.ts tests/acquisition.test.ts tests/navigation.test.ts` for all instrument checks. The reference tools are not runtime or test dependencies.
