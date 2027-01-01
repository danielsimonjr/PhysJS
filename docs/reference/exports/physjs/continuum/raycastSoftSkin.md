[PhysJS Reference](../../index.md) / [Continuum](index.md) / raycastSoftSkin

# raycastSoftSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin-query.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-skin-query.ts#L58)

**Usage**

```ts
raycastSoftSkin(skin, origin, direction, maxDistance?)
```

Closest double-sided surface crossing. A ray from inside returns the exit.

## Import

```ts
import { raycastSoftSkin } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function raycastSoftSkin(skin: SoftSkin, origin: NumericInput, direction: NumericInput, maxDistance?: number): SoftSkinHit | undefined
```

## See Also

[`projectSoftSkin`](projectSoftSkin.md) · [`SoftSkinHit`](SoftSkinHit.md) · [`SoftSkinProjection`](SoftSkinProjection.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin-query.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-skin-query.ts#L58)

<!-- END GENERATED -->
