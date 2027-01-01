[PhysJS Reference](../../index.md) / [Continuum](index.md) / sampleSoftSkin

# sampleSoftSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-skin.ts#L198)

**Usage**

```ts
sampleSoftSkin(skin, element, barycentric)
```

Evaluate an element material point, combining shared host particle weights.

## Import

```ts
import { sampleSoftSkin } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sampleSoftSkin(skin: SoftSkin, element: number, barycentric: NumericInput): SoftSkinPoint
```

## See Also

[`applySoftSkinForce`](applySoftSkinForce.md) · [`applySoftSkinImpulse`](applySoftSkinImpulse.md) · [`SoftSkinBuffers`](SoftSkinBuffers.md) · [`SoftSkinPoint`](SoftSkinPoint.md) · [`softSkinVertex`](softSkinVertex.md) · [`updateSoftSkin`](updateSoftSkin.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-skin.ts#L198)

<!-- END GENERATED -->
