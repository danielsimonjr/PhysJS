[PhysJS Reference](../../index.md) / [Continuum](index.md) / applySoftImpulseAtPoint

# applySoftImpulseAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-particle-loads.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-particle-loads.ts#L99)

**Usage**

```ts
applySoftImpulseAtPoint(s, impulse, point, radius)
```

Per-particle impulse in N s with linear distance falloff. A nonpositive radius is unbounded.

## Import

```ts
import { applySoftImpulseAtPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applySoftImpulseAtPoint(s: SoftBody, impulse: NumericInput, point: NumericInput, radius: number): void
```

## See Also

[`addSoftBodyForce`](addSoftBodyForce.md) · [`addSoftParticleForce`](addSoftParticleForce.md) · [`applySoftBodyImpulse`](applySoftBodyImpulse.md) · [`applySoftParticleImpulse`](applySoftParticleImpulse.md) · [`applySoftRadialImpulse`](applySoftRadialImpulse.md) · [`applySoftVelocityChange`](applySoftVelocityChange.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-particle-loads.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-particle-loads.ts#L99)

<!-- END GENERATED -->
