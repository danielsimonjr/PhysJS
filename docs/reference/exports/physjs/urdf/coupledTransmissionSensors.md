[PhysJS Reference](../../index.md) / [URDF](index.md) / coupledTransmissionSensors

# coupledTransmissionSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-coupled.ts#L125)

**Usage**

```ts
coupledTransmissionSensors(tx, absolutePosition, torqueSensor)
```

ROS absolute encoders and torque sensors. Differential bypass swaps the absolute channels.

## Import

```ts
import { coupledTransmissionSensors } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function coupledTransmissionSensors(tx: CoupledTransmission, absolutePosition: Pair, torqueSensor: Pair): { absolutePosition: readonly [number, number]; torqueSensor: readonly [number, number]; }
```

## See Also

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`TransmissionEffortConvention`](TransmissionEffortConvention.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-coupled.ts#L125)

<!-- END GENERATED -->
