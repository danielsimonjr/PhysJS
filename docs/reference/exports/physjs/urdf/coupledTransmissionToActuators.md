[PhysJS Reference](../../index.md) / [URDF](index.md) / coupledTransmissionToActuators

# coupledTransmissionToActuators

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-coupled.ts#L104)

**Usage**

```ts
coupledTransmissionToActuators(tx, states, convention)
```

Transform from joint to actuator space, including back-driven motion and torque.

## Import

```ts
import { coupledTransmissionToActuators } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function coupledTransmissionToActuators(tx: CoupledTransmission, states: Pair<TransmissionState>, convention?: TransmissionEffortConvention): Pair<TransmissionState>
```

## See Also

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`TransmissionEffortConvention`](TransmissionEffortConvention.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-coupled.ts#L104)

<!-- END GENERATED -->
