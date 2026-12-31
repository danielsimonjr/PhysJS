[PhysJS Reference](../../index.md) / [Acquisition](index.md) / getSensorStatus

# getSensorStatus

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:411`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/acquisition.ts#L411)

**Usage**

```ts
getSensorStatus(manager, id)
```

Counts distinguish missed deadlines from captured packets evicted by a full queue.

## Import

```ts
import { getSensorStatus } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getSensorStatus(manager: SensorManager, id: string): { captured: number; missed: number; dropped: number; queued: number; ready: number; nextTime: number; }
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`restoreSensors`](restoreSensors.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md) · [`SensorPacket`](SensorPacket.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L411`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/acquisition.ts#L411)

<!-- END GENERATED -->
