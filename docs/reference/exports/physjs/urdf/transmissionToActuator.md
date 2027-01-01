[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionToActuator

# transmissionToActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/urdf-transmission.ts#L55)

**Usage**

```ts
transmissionToActuator(__0, state)
```

Convert joint position, speed and effort to actuator units.

## Import

```ts
import { transmissionToActuator } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function transmissionToActuator({ reduction: n, offset }: Ratio, state: TransmissionState): TransmissionState
```

## See Also

[`commandUrdfActuator`](commandUrdfActuator.md) · [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`TransmissionState`](TransmissionState.md) · [`transmissionToJoint`](transmissionToJoint.md) · [`UrdfTransmission`](UrdfTransmission.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/urdf-transmission.ts#L55)

<!-- END GENERATED -->
