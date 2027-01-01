[PhysJS Reference](../../index.md) / [Continuum](index.md) / sampleSoftSkin

# sampleSoftSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-skin.ts#L198)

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
- Source [`functions/src/continuum/soft-skin.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-skin.ts#L198)

<!-- END GENERATED -->
