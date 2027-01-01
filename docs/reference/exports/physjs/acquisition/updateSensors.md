[PhysJS Reference](../../index.md) / [Acquisition](index.md) / updateSensors

# updateSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:347`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/acquisition.ts#L347)

**Usage**

```ts
updateSensors(manager)
```

Update after a physics advance. A late stream captures only the latest due reading and counts earlier deadlines as missed. Commit all streams together.

## Import

```ts
import { updateSensors } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function updateSensors(manager: SensorManager): number
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`restoreSensors`](restoreSensors.md) · [`SensorDescriptor`](SensorDescriptor.md) · [`SensorManager`](SensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L347`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/acquisition.ts#L347)

<!-- END GENERATED -->
