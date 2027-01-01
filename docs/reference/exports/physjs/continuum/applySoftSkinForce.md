[PhysJS Reference](../../index.md) / [Continuum](index.md) / applySoftSkinForce

# applySoftSkinForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin.ts:284`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-skin.ts#L284)

**Usage**

```ts
applySoftSkinForce(point, force)
```

Distribute a point force in N by the transpose of the embedding map.

## Import

```ts
import { applySoftSkinForce } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applySoftSkinForce(point: SoftSkinPoint, force: NumericInput): { mobile: number[]; pinned: number[]; }
```

## See Also

[`applySoftSkinImpulse`](applySoftSkinImpulse.md) · [`sampleSoftSkin`](sampleSoftSkin.md) · [`SoftSkinBuffers`](SoftSkinBuffers.md) · [`SoftSkinPoint`](SoftSkinPoint.md) · [`softSkinVertex`](softSkinVertex.md) · [`updateSoftSkin`](updateSoftSkin.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin.ts#L284`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-skin.ts#L284)

<!-- END GENERATED -->
