[PhysJS Reference](../../index.md) / [Continuum](index.md) / applySoftRadialImpulse

# applySoftRadialImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-particle-loads.ts:109`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-particle-loads.ts#L109)

**Usage**

```ts
applySoftRadialImpulse(s, center, magnitude, radius)
```

Radial impulse in N s. Negative magnitudes attract. A particle at the center receives none.

## Import

```ts
import { applySoftRadialImpulse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function applySoftRadialImpulse(s: SoftBody, center: NumericInput, magnitude: number, radius: number): void
```

## See Also

[`addSoftBodyForce`](addSoftBodyForce.md) · [`addSoftParticleForce`](addSoftParticleForce.md) · [`applySoftBodyImpulse`](applySoftBodyImpulse.md) · [`applySoftImpulseAtPoint`](applySoftImpulseAtPoint.md) · [`applySoftParticleImpulse`](applySoftParticleImpulse.md) · [`applySoftVelocityChange`](applySoftVelocityChange.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-particle-loads.ts#L109`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-particle-loads.ts#L109)

<!-- END GENERATED -->
