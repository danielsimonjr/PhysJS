[PhysJS Reference](../../index.md) / [Multibody](index.md) / inverseDynamics

# inverseDynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:190`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/dynamics.ts#L190)

**Usage**

```ts
inverseDynamics(m, accelerations)
```

Generalized forces and torques required for the specified joint accelerations.

## Import

```ts
import { inverseDynamics } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function inverseDynamics(m: Multibody, accelerations: NumericInput): Float64Array
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardDynamics`](forwardDynamics.md) · [`forwardKinematics`](forwardKinematics.md) · [`multibodyEnergy`](multibodyEnergy.md) · [`MultibodyFrame`](MultibodyFrame.md) · [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L190`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/dynamics.ts#L190)

<!-- END GENERATED -->
