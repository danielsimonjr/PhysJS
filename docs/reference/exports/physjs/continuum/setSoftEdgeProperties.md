[PhysJS Reference](../../index.md) / [Continuum](index.md) / setSoftEdgeProperties

# setSoftEdgeProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:313`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-body.ts#L313)

**Usage**

```ts
setSoftEdgeProperties(s, i, patch)
```

Patch one live spring without changing its deformation history. Null resets all overrides, including the strength multiplier.

## Import

```ts
import { setSoftEdgeProperties } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setSoftEdgeProperties(s: SoftBody, i: number, patch: Omit<SoftEdgeOverride, "edge"> | null): void
```

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L313`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-body.ts#L313)

<!-- END GENERATED -->
