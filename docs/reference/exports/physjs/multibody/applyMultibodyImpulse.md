[PhysJS Reference](../../index.md) / [Multibody](index.md) / applyMultibodyImpulse

# applyMultibodyImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:307`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/dynamics.ts#L307)

**Usage**

```ts
applyMultibodyImpulse(m, id, impulse, point, angularImpulse)
```

Apply a world-space impulse at a point and an optional angular impulse.

## Import

```ts
import { applyMultibodyImpulse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyMultibodyImpulse(m: Multibody, id: string, impulse: NumericInput, point?: NumericInput, angularImpulse?: NumericInput): void
```

## See Also

[`forwardDynamics`](forwardDynamics.md) · [`forwardKinematics`](forwardKinematics.md) · [`inverseDynamics`](inverseDynamics.md) · [`multibodyEnergy`](multibodyEnergy.md) · [`MultibodyFrame`](MultibodyFrame.md) · [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L307`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/dynamics.ts#L307)

<!-- END GENERATED -->
