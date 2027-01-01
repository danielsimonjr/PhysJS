[PhysJS Reference](../../index.md) / [Continuum](index.md) / applySoftSkinImpulse

# applySoftSkinImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin.ts:289`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-skin.ts#L289)

**Usage**

```ts
applySoftSkinImpulse(point, impulse)
```

Distribute an instantaneous impulse in N s. The returned pinned share goes to supports.

## Import

```ts
import { applySoftSkinImpulse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applySoftSkinImpulse(point: SoftSkinPoint, impulse: NumericInput): { mobile: number[]; pinned: number[]; }
```

## See Also

[`applySoftSkinForce`](applySoftSkinForce.md) · [`sampleSoftSkin`](sampleSoftSkin.md) · [`SoftSkinBuffers`](SoftSkinBuffers.md) · [`SoftSkinPoint`](SoftSkinPoint.md) · [`softSkinVertex`](softSkinVertex.md) · [`updateSoftSkin`](updateSoftSkin.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin.ts#L289`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-skin.ts#L289)

<!-- END GENERATED -->
