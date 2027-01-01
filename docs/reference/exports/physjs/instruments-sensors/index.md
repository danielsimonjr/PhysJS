[PhysJS Reference](../../index.md) / Instruments & Sensors

# Instruments & Sensors

<!-- BEGIN GENERATED (api-docs-gen) -->

17 public exports in category **Instruments & Sensors**.

| Export | Kind | Description |
| --- | --- | --- |
| [`captureDepth`](captureDepth.md) | function | `captureDepth(world, mount, options)` renders an ideal pinhole optical-axis depth image from `mount` in a 3-D world and returns `{ time, wid |
| [`createImu`](createImu.md) | function | `createImu(world, mount)` initializes an inertial measurement unit on `mount.body` in a 3-D world by recording the local mount pose and seed |
| [`DepthFrame`](DepthFrame.md) | interface | Depth measurements for one image. |
| [`DepthOptions`](DepthOptions.md) | interface | Projection and range settings for a depth image. |
| [`Imu`](Imu.md) | interface | State of an inertial measurement unit. |
| [`ImuSample`](ImuSample.md) | interface | Inertial measurement for one sample. |
| [`InstrumentMount`](InstrumentMount.md) | interface | Pose of an instrument relative to its host. |
| [`instrumentPose`](instrumentPose.md) | function | `instrumentPose(world, mount)` computes the world-frame pose of an instrument mounted on `mount.body` in a 3-D world by composing the body's |
| [`LidarReturn`](LidarReturn.md) | interface | Measurement along a lidar ray. |
| [`RadarOptions`](RadarOptions.md) | interface | Radar sampling and detection settings. |
| [`RadarReturn`](RadarReturn.md) | interface | Radar measurement of a detected target. |
| [`readImu`](readImu.md) | function | `readImu(imu)` computes the average rigid-body specific force (m/s²) and current angular velocity (rad/s) in instrument axes over the elapse |
| [`ScanFrame`](ScanFrame.md) | interface | Measurements collected in one sensor scan. |
| [`scanLidar`](scanLidar.md) | function | `scanLidar(world, mount, options)` casts a grid of 3-D rays from `mount` along `(azimuth, elevation)` directions in instrument axes and retu |
| [`ScanOptions`](ScanOptions.md) | interface | Ray sampling settings for a scan. |
| [`scanRadar`](scanRadar.md) | function | `scanRadar(world, mount, options)` casts a 3-D scan grid from `mount` and augments each hit with target relative velocity, radial range rate |
| [`SensorNoise`](SensorNoise.md) | interface | Noise controls for a sensor reading. |

<!-- END GENERATED -->
