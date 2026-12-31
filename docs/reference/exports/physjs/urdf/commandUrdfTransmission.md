[PhysJS Reference](../../index.md) / [URDF](index.md) / commandUrdfTransmission

# commandUrdfTransmission

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:180`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/urdf-coupled.ts#L180)

**Usage**

```ts
commandUrdfTransmission(robot, name, command)
```

Submit one complete command in actuator role order. Report accepted actuator speeds or efforts. Omit the command to release both drives.

## Import

```ts
import { commandUrdfTransmission } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function commandUrdfTransmission(robot: UrdfRobot, name: string, command?: UrdfTransmissionCommand): Pair | undefined
```

## See Also

[`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`TransmissionEffortConvention`](TransmissionEffortConvention.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L180`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/urdf-coupled.ts#L180)

<!-- END GENERATED -->
