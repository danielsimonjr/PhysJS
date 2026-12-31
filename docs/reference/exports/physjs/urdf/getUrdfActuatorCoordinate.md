[PhysJS Reference](../../index.md) / [URDF](index.md) / getUrdfActuatorCoordinate

# getUrdfActuatorCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-transmission.ts#L84)

**Usage**

```ts
getUrdfActuatorCoordinate(robot, actuator)
```

Read the position and speed of the named actuator.

## Import

```ts
import { getUrdfActuatorCoordinate } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getUrdfActuatorCoordinate(robot: UrdfRobot, actuator: string): { position: number; speed: number; }
```

## See Also

[`commandUrdfActuator`](commandUrdfActuator.md) · [`TransmissionState`](TransmissionState.md) · [`transmissionToActuator`](transmissionToActuator.md) · [`transmissionToJoint`](transmissionToJoint.md) · [`UrdfTransmission`](UrdfTransmission.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-transmission.ts#L84)

<!-- END GENERATED -->
