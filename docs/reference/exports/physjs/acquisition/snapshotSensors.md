[PhysJS Reference](../../index.md) / [Acquisition](index.md) / snapshotSensors

# snapshotSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:436`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/acquisition.ts#L436)

**Usage**

```ts
snapshotSensors(manager)
```

Save the acquisition clock, IMU differences, drift and all pending readings. Save the matching physics world separately with snapshot().

## Import

```ts
import { snapshotSensors } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function snapshotSensors(manager: SensorManager): ArrayBuffer
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`restoreSensors`](restoreSensors.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L436`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/acquisition.ts#L436)

<!-- END GENERATED -->
