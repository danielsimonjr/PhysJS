[PhysJS Reference](../../index.md) / [Continuum](index.md) / softState

# softState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:671`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-body.ts#L671)

**Usage**

```ts
softState(s)
```

Read a copy suitable for rendering or quantitative diagnostics.

## Import

```ts
import { softState } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function softState(s: SoftBody): { positions: number[][]; velocities: number[][]; mass: number; center: number[]; volume: number; invertedCells: number[]; }
```

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L671`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-body.ts#L671)

<!-- END GENERATED -->
