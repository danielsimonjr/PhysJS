[PhysJS Reference](../../index.md) / Acquisition

# Acquisition

<!-- BEGIN GENERATED (api-docs-gen) -->

9 public exports in category **Acquisition**.

| Export | Kind | Description |
| --- | --- | --- |
| [`createSensorManager`](createSensorManager.md) | function | `createSensorManager(world, descriptors)` validates and copies a list of 3-D sensor stream descriptors and returns a `SensorManager` anchore |
| [`drainSensorPackets`](drainSensorPackets.md) | function | `drainSensorPackets(manager, id?)` removes and returns all packets currently available for delivery from `manager` (or from the single strea |
| [`getSensorStatus`](getSensorStatus.md) | function | `getSensorStatus(manager, id)` returns acquisition counters and the next scheduled deadline for stream `id` in `manager` without modifying t |
| [`restoreSensors`](restoreSensors.md) | function | `restoreSensors(world, data)` decodes a binary checkpoint from `snapshotSensors` (`ArrayBuffer` or `Uint8Array`), validates its checksum and |
| [`SensorDescriptor`](SensorDescriptor.md) | type | Configuration for a sensor in the acquisition schedule. |
| [`SensorManager`](SensorManager.md) | interface | State for scheduling and collecting sensor readings. |
| [`SensorPacket`](SensorPacket.md) | type | Sensor output with acquisition metadata. |
| [`snapshotSensors`](snapshotSensors.md) | function | `snapshotSensors(manager)` serializes the acquisition clock, stream descriptors, IMU difference state, noise drift, pending packet queues, a |
| [`updateSensors`](updateSensors.md) | function | `updateSensors(manager)` evaluates all streams in `manager` at the current `manager.world.time`, captures at most one latest due packet per  |

<!-- END GENERATED -->
