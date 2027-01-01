[PhysJS Reference](../../index.md) / [URDF](index.md) / coupledTransmissionSensors

# coupledTransmissionSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf-coupled.ts#L125)

**Usage**

```ts
coupledTransmissionSensors(tx, absolutePosition, torqueSensor)
```

ROS absolute encoders and torque sensors. Differential bypass swaps the absolute channels.

## Import

```ts
import { coupledTransmissionSensors } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function coupledTransmissionSensors(tx: CoupledTransmission, absolutePosition: Pair, torqueSensor: Pair): { absolutePosition: readonly [number, number]; torqueSensor: readonly [number, number]; }
```

## See Also

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`TransmissionEffortConvention`](TransmissionEffortConvention.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf-coupled.ts#L125)

<!-- END GENERATED -->
