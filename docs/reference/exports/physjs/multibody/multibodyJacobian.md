[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyJacobian

# multibodyJacobian

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:269`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/dynamics.ts#L269)

**Usage**

```ts
multibodyJacobian(m, id, point)
```

Six by DOF matrix, world linear rows followed by angular rows, default point at COM.

## Import

```ts
import { multibodyJacobian } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyJacobian(m: Multibody, id: string, point?: NumericInput): number[][]
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardDynamics`](forwardDynamics.md) · [`forwardKinematics`](forwardKinematics.md) · [`inverseDynamics`](inverseDynamics.md) · [`multibodyEnergy`](multibodyEnergy.md) · [`MultibodyFrame`](MultibodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L269`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/dynamics.ts#L269)

<!-- END GENERATED -->
