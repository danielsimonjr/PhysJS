[PhysJS Reference](../../index.md) / [Multibody](index.md) / forwardDynamics

# forwardDynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:295`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/dynamics.ts#L295)

**Usage**

```ts
forwardDynamics(m, efforts)
```

Acceleration with loop reactions, excluding servo efforts and stop impulses.

## Import

```ts
import { forwardDynamics } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function forwardDynamics(m: Multibody, efforts: NumericInput): Float64Array
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardKinematics`](forwardKinematics.md) · [`inverseDynamics`](inverseDynamics.md) · [`multibodyEnergy`](multibodyEnergy.md) · [`MultibodyFrame`](MultibodyFrame.md) · [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L295`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/dynamics.ts#L295)

<!-- END GENERATED -->
