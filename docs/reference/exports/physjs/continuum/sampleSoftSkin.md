[PhysJS Reference](../../index.md) / [Continuum](index.md) / sampleSoftSkin

# sampleSoftSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-skin.ts#L198)

**Usage**

```ts
sampleSoftSkin(skin, element, barycentric)
```

Evaluate an element material point, combining shared host particle weights.

## Import

```ts
import { sampleSoftSkin } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function sampleSoftSkin(skin: SoftSkin, element: number, barycentric: NumericInput): SoftSkinPoint
```

## See Also

[`applySoftSkinForce`](applySoftSkinForce.md) · [`applySoftSkinImpulse`](applySoftSkinImpulse.md) · [`SoftSkinBuffers`](SoftSkinBuffers.md) · [`SoftSkinPoint`](SoftSkinPoint.md) · [`softSkinVertex`](softSkinVertex.md) · [`updateSoftSkin`](updateSoftSkin.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-skin.ts#L198)

<!-- END GENERATED -->
