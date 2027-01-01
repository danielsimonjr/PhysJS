[PhysJS Reference](../../index.md) / [Acquisition](index.md) / SensorManager

# SensorManager

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L137)

**Usage**

```ts
interface SensorManager
```

State for scheduling and collecting sensor readings.

## Import

```ts
import type { SensorManager } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SensorManager
```

## Public Members

<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-epoch"></a>
- `readonly epoch: number` — *Unverified: no doc comment*
<a id="member-streams"></a>
- `readonly streams: ReadonlyMap<string, Stream>` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`restoreSensors`](restoreSensors.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorPacket`](SensorPacket.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L137)

<!-- END GENERATED -->
