[PhysJS Reference](../../index.md) / [Acquisition](index.md) / restoreSensors

# restoreSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:522`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/acquisition.ts#L522)

**Usage**

```ts
restoreSensors(world, data)
```

Resume a trusted local checkpoint against its matching world and body handles.

## Import

```ts
import { restoreSensors } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function restoreSensors(world: World, data: ArrayBuffer | Uint8Array): SensorManager
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md) · [`SensorPacket`](SensorPacket.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L522`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/acquisition.ts#L522)

<!-- END GENERATED -->
