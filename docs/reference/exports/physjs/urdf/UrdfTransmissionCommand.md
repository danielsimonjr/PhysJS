[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfTransmissionCommand

# UrdfTransmissionCommand

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:169`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-coupled.ts#L169)

**Usage**

```ts
type UrdfTransmissionCommand
```

Paired targets use actuator units. Motor caps are per joint. Open-loop effort commands can additionally bound each actuator.

## Import

```ts
import type { UrdfTransmissionCommand } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type UrdfTransmissionCommand = {
  readonly target: Pair;
  readonly maxJointEffort?: Pair;
} & (
  | { readonly mode: 'effort'; readonly maxEffort?: Pair }
  | { readonly mode: 'speed' }
  | { readonly mode: 'position'; readonly dt: number }
);
```

## See Also

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L169`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-coupled.ts#L169)

<!-- END GENERATED -->
