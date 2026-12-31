[PhysJS Reference](../../index.md) / [URDF](index.md) / getUrdfTransmissionState

# getUrdfTransmissionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:149`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/urdf-coupled.ts#L149)

**Usage**

```ts
getUrdfTransmissionState(robot, name, jointEfforts)
```

Live joint and actuator state. By default effort reads the last velocity motor reaction. Pass measured joint efforts for externally applied loads.

## Import

```ts
import { getUrdfTransmissionState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getUrdfTransmissionState(robot: UrdfRobot, name: string, jointEfforts?: Pair): { joints: readonly [TransmissionState, TransmissionState]; actuators: Pair<TransmissionState>; }
```

## See Also

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`TransmissionEffortConvention`](TransmissionEffortConvention.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L149`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/urdf-coupled.ts#L149)

<!-- END GENERATED -->
