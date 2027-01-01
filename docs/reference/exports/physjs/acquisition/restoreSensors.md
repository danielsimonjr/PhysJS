[PhysJS Reference](../../index.md) / [Acquisition](index.md) / restoreSensors

# restoreSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:522`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/acquisition.ts#L522)

**Usage**

```ts
restoreSensors(world, data)
```

Resume a trusted local checkpoint against its matching world and body handles.

## Import

```ts
import { restoreSensors } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function restoreSensors(world: World, data: ArrayBuffer | Uint8Array): SensorManager
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md) · [`SensorPacket`](SensorPacket.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L522`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/acquisition.ts#L522)

<!-- END GENERATED -->
