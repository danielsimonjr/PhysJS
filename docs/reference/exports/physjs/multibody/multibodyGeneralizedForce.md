[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyGeneralizedForce

# multibodyGeneralizedForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:279`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/dynamics.ts#L279)

**Usage**

```ts
multibodyGeneralizedForce(m, id, force, point, torque)
```

Transfer a world force at a point and an optional free couple to joint space.

## Import

```ts
import { multibodyGeneralizedForce } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function multibodyGeneralizedForce(m: Multibody, id: string, force: NumericInput, point?: NumericInput, torque?: NumericInput): Float64Array
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardDynamics`](forwardDynamics.md) · [`forwardKinematics`](forwardKinematics.md) · [`inverseDynamics`](inverseDynamics.md) · [`multibodyEnergy`](multibodyEnergy.md) · [`MultibodyFrame`](MultibodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L279`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/dynamics.ts#L279)

<!-- END GENERATED -->
