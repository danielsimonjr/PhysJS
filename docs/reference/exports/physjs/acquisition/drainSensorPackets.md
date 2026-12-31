[PhysJS Reference](../../index.md) / [Acquisition](index.md) / drainSensorPackets

# drainSensorPackets

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:399`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/acquisition.ts#L399)

**Usage**

```ts
drainSensorPackets(manager, id)
```

Return and remove available packets in delivery order. Ties use declaration order.

## Import

```ts
import { drainSensorPackets } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function drainSensorPackets(manager: SensorManager, id?: string): SensorPacket[]
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`getSensorStatus`](getSensorStatus.md) · [`restoreSensors`](restoreSensors.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md) · [`SensorPacket`](SensorPacket.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L399`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/acquisition.ts#L399)

<!-- END GENERATED -->
