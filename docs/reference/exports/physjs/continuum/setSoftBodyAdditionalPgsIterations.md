[PhysJS Reference](../../index.md) / [Continuum](index.md) / setSoftBodyAdditionalPgsIterations

# setSoftBodyAdditionalPgsIterations

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:720`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-body.ts#L720)

**Usage**

```ts
setSoftBodyAdditionalPgsIterations(s, count, timing?)
```

Update the lattice's extra velocity iterations. Rapier 0.21.0 rebuilds island budgets after the next step. Use immediate to take effect before it.

## Import

```ts
import { setSoftBodyAdditionalPgsIterations } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setSoftBodyAdditionalPgsIterations(s: SoftBody, count: number, timing?: 'after-step' | 'immediate'): void
```

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L720`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-body.ts#L720)

<!-- END GENERATED -->
