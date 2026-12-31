[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyEnergy

# multibodyEnergy

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:325`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/dynamics.ts#L325)

**Usage**

```ts
multibodyEnergy(m)
```

Kinetic, gravitational and optional planetary tooth energies in joules. Gravity uses the world origin.

## Import

```ts
import { multibodyEnergy } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyEnergy(m: Multibody): { total: number; elastic: number; kinetic: number; potential: number; }
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardDynamics`](forwardDynamics.md) · [`forwardKinematics`](forwardKinematics.md) · [`inverseDynamics`](inverseDynamics.md) · [`MultibodyFrame`](MultibodyFrame.md) · [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L325`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/dynamics.ts#L325)

<!-- END GENERATED -->
