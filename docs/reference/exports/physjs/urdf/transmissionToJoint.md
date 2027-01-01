[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionToJoint

# transmissionToJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/urdf-transmission.ts#L42)

**Usage**

```ts
transmissionToJoint(__0, state)
```

Transform a measured or commanded position, speed and effort while preserving shaft power.

## Import

```ts
import { transmissionToJoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function transmissionToJoint({ reduction: n, offset }: Ratio, state: TransmissionState): TransmissionState
```

## See Also

[`commandUrdfActuator`](commandUrdfActuator.md) · [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`TransmissionState`](TransmissionState.md) · [`transmissionToActuator`](transmissionToActuator.md) · [`UrdfTransmission`](UrdfTransmission.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/urdf-transmission.ts#L42)

<!-- END GENERATED -->
