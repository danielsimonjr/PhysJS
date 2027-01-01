[PhysJS Reference](../../index.md) / [URDF](index.md) / commandUrdfActuator

# commandUrdfActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:102`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-transmission.ts#L102)

**Usage**

```ts
commandUrdfActuator(robot, actuator, command)
```

Command in actuator units. Returns the limited actuator effort, or speed for both speed and position requests. Omit the command to release the joint motor.

## Import

```ts
import { commandUrdfActuator } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function commandUrdfActuator(robot: UrdfRobot, actuator: string, command?: UrdfMotorCommand): number
```

## See Also

[`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`TransmissionState`](TransmissionState.md) · [`transmissionToActuator`](transmissionToActuator.md) · [`transmissionToJoint`](transmissionToJoint.md) · [`UrdfTransmission`](UrdfTransmission.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L102`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-transmission.ts#L102)

<!-- END GENERATED -->
