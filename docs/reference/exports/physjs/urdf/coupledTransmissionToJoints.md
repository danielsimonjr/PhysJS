[PhysJS Reference](../../index.md) / [URDF](index.md) / coupledTransmissionToJoints

# coupledTransmissionToJoints

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/urdf-coupled.ts#L80)

**Usage**

```ts
coupledTransmissionToJoints(tx, states, convention)
```

Transform from actuator to joint space. The default effort map preserves power.

## Import

```ts
import { coupledTransmissionToJoints } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function coupledTransmissionToJoints(tx: CoupledTransmission, states: Pair<TransmissionState>, convention?: TransmissionEffortConvention): Pair<TransmissionState>
```

## See Also

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`TransmissionEffortConvention`](TransmissionEffortConvention.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/urdf-coupled.ts#L80)

<!-- END GENERATED -->
