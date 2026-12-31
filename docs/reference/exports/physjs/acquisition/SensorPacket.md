[PhysJS Reference](../../index.md) / [Acquisition](index.md) / SensorPacket

# SensorPacket

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/acquisition.ts#L110)

**Usage**

```ts
type SensorPacket
```

Sensor output with acquisition metadata.

## Import

```ts
import type { SensorPacket } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SensorPacket = Reading & {
  readonly id: string;
  /** One-based deadline index. Gaps mark skipped or evicted readings. */
  readonly sequence: number;
  readonly scheduledTime: number;
  readonly availableTime: number;
};
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`restoreSensors`](restoreSensors.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/acquisition.ts#L110)

<!-- END GENERATED -->
