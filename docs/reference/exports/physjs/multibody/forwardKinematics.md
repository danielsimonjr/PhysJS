[PhysJS Reference](../../index.md) / [Multibody](index.md) / forwardKinematics

# forwardKinematics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/dynamics.ts#L47)

**Usage**

```ts
forwardKinematics(m, accelerations)
```

Recursive spatial kinematics. Omitted joint accelerations default to zero.

## Import

```ts
import { forwardKinematics } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function forwardKinematics(m: Multibody, accelerations?: NumericInput): MultibodyFrame[]
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardDynamics`](forwardDynamics.md) · [`inverseDynamics`](inverseDynamics.md) · [`multibodyEnergy`](multibodyEnergy.md) · [`MultibodyFrame`](MultibodyFrame.md) · [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/dynamics.ts#L47)

<!-- END GENERATED -->
