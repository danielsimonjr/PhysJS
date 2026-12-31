[PhysJS Reference](../../index.md) / Acquisition

# Acquisition

<!-- BEGIN GENERATED (api-docs-gen) -->

9 public exports in category **Acquisition**.

| Export | Kind | Description |
| --- | --- | --- |
| [`createSensorManager`](createSensorManager.md) | function | Validate and copy stream configurations. The manager never advances the physics world. |
| [`drainSensorPackets`](drainSensorPackets.md) | function | Return and remove available packets in delivery order. Ties use declaration order. |
| [`getSensorStatus`](getSensorStatus.md) | function | Counts distinguish missed deadlines from captured packets evicted by a full queue. |
| [`restoreSensors`](restoreSensors.md) | function | Resume a trusted local checkpoint against its matching world and body handles. |
| [`SensorDescriptor`](SensorDescriptor.md) | type | Configuration for a sensor in the acquisition schedule. |
| [`SensorManager`](SensorManager.md) | interface | State for scheduling and collecting sensor readings. |
| [`SensorPacket`](SensorPacket.md) | type | Sensor output with acquisition metadata. |
| [`snapshotSensors`](snapshotSensors.md) | function | Save the acquisition clock, IMU differences, drift and all pending readings. Save the matching physics world separately with snapshot(). |
| [`updateSensors`](updateSensors.md) | function | Update after a physics advance. A late stream captures only the latest due reading and counts earlier deadlines as missed. Commit all stream |

<!-- END GENERATED -->
