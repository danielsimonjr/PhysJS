[PhysJS Reference](../../index.md) / [Continuum](index.md) / granularResistanceTorque

# granularResistanceTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:515`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/granular.ts#L515)

**Usage**

```ts
granularResistanceTorque(normal, relativeSpin, load, effectiveRadius, rollingFriction, spinningFriction, dt, inverseInertia, spinInverseInertia?)
```

Evaluate rolling and spinning resistance torque (N m) opposing `relativeSpin` (capped by the one-step stopping torque for `inverseInertia`).

## Import

```ts
import { granularResistanceTorque } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function granularResistanceTorque(normal: readonly number[], relativeSpin: readonly number[], load: number, effectiveRadius: number, rollingFriction: number, spinningFriction: number, dt: number, inverseInertia: number, spinInverseInertia?: number): number[]
```

## See Also

[`createGranular`](createGranular.md) · [`EffectiveGranularContact`](EffectiveGranularContact.md) · [`grainMaterial`](grainMaterial.md) · [`Granular`](Granular.md) · [`GranularCohesionModel`](GranularCohesionModel.md) · [`GranularContactModel`](GranularContactModel.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/granular.ts#L515`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/granular.ts#L515)

<!-- END GENERATED -->
