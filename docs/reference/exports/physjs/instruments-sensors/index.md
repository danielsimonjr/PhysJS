[PhysJS Reference](../../index.md) / Instruments & Sensors

# Instruments & Sensors

<!-- BEGIN GENERATED (api-docs-gen) -->

17 public exports in category **Instruments & Sensors**.

| Export | Kind | Description |
| --- | --- | --- |
| [`captureDepth`](captureDepth.md) | function | Ideal square pixels, centred principal point, top-left first. |
| [`createImu`](createImu.md) | function | Seed the finite difference at the current world time. Recreate after restoring a snapshot. |
| [`DepthFrame`](DepthFrame.md) | interface | Depth measurements for one image. |
| [`DepthOptions`](DepthOptions.md) | interface | Projection and range settings for a depth image. |
| [`Imu`](Imu.md) | interface | State of an inertial measurement unit. |
| [`ImuSample`](ImuSample.md) | interface | Inertial measurement for one sample. |
| [`InstrumentMount`](InstrumentMount.md) | interface | Pose of an instrument relative to its host. |
| [`instrumentPose`](instrumentPose.md) | function | Sensor pose in world coordinates, including the fixed mount transform. |
| [`LidarReturn`](LidarReturn.md) | interface | Measurement along a lidar ray. |
| [`RadarOptions`](RadarOptions.md) | interface | Radar sampling and detection settings. |
| [`RadarReturn`](RadarReturn.md) | interface | Radar measurement of a detected target. |
| [`readImu`](readImu.md) | function | Average COM and angular accelerations over the interval, using the current lever arm and spin. |
| [`ScanFrame`](ScanFrame.md) | interface | Measurements collected in one sensor scan. |
| [`scanLidar`](scanLidar.md) | function | Cast the lidar scan rays and collect their returns. |
| [`ScanOptions`](ScanOptions.md) | interface | Ray sampling settings for a scan. |
| [`scanRadar`](scanRadar.md) | function | Sample the scene for radar returns. |
| [`SensorNoise`](SensorNoise.md) | interface | Noise controls for a sensor reading. |

<!-- END GENERATED -->
