[PhysJS Reference](../../index.md) / [Acquisition](index.md) / snapshotSensors

# snapshotSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:436`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/acquisition.ts#L436)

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
- Source [`functions/src/acquisition.ts#L436`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/acquisition.ts#L436)

<!-- END GENERATED -->
