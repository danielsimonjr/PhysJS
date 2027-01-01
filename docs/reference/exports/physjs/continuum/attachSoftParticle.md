[PhysJS Reference](../../index.md) / [Continuum](index.md) / attachSoftParticle

# attachSoftParticle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:640`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-body.ts#L640)

**Usage**

```ts
attachSoftParticle(s, i, body)
```

Bind a free particle at its current world position. The rigid body receives the reaction.

## Import

```ts
import { attachSoftParticle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function attachSoftParticle(s: SoftBody, i: number, body: BodyHandle): JointHandle
```

## See Also

[`addSoftBody`](addSoftBody.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md) · [`isSoftVolumePreservationEnabled`](isSoftVolumePreservationEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L640`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-body.ts#L640)

<!-- END GENERATED -->
