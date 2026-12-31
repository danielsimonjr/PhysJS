[PhysJS Reference](../../index.md) / [Acquisition](index.md) / createSensorManager

# createSensorManager

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:201`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/acquisition.ts#L201)

**Usage**

```ts
createSensorManager(world, descriptors)
```

Validate and copy stream configurations. The manager never advances the physics world.

## Import

```ts
import { createSensorManager } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createSensorManager(world: World, descriptors: readonly SensorDescriptor[]): SensorManager
```

## See Also

[`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`restoreSensors`](restoreSensors.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md) · [`SensorPacket`](SensorPacket.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L201`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/acquisition.ts#L201)

<!-- END GENERATED -->
