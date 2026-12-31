[PhysJS Reference](../../index.md) / [URDF](index.md) / commandUrdfMotor

# commandUrdfMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-motor.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/urdf-motor.ts#L27)

**Usage**

```ts
commandUrdfMotor(robot, name, command)
```

Sample a motor command before advancing the world. The position target is the desired coordinate at the end of dt. Speed persists until changed or disabled. Efforts accumulate for one step. Returns the limited speed or effort, or undefined when releasing a drive.

## Import

```ts
import { commandUrdfMotor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function commandUrdfMotor(robot: UrdfRobot, name: string, command?: UrdfMotorCommand): number
```

## See Also

[`UrdfMotorCommand`](UrdfMotorCommand.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-motor.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/urdf-motor.ts#L27)

<!-- END GENERATED -->
