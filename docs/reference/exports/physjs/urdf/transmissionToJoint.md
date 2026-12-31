[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionToJoint

# transmissionToJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/urdf-transmission.ts#L42)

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
- Source [`functions/src/urdf-transmission.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/urdf-transmission.ts#L42)

<!-- END GENERATED -->
