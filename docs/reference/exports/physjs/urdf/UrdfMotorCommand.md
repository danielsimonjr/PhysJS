[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfMotorCommand

# UrdfMotorCommand

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/urdf-motor.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-motor.ts#L10)

**Usage**

```ts
type UrdfMotorCommand
```

Motor targets and effort limits for a robot joint.

## Import

```ts
import type { UrdfMotorCommand } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type UrdfMotorCommand = {
  /** Maximum force (N) or torque (N m). May further restrict a joint's effort rating. */
  readonly maxEffort?: number;
} & (
  | { readonly mode: 'speed'; readonly target: number }
  | { readonly mode: 'position'; readonly target: number; readonly dt: number }
  | { readonly mode: 'effort'; readonly target: number }
);
```

## See Also

[`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`CoupledTransmission`](CoupledTransmission.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-motor.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-motor.ts#L10)

<!-- END GENERATED -->
