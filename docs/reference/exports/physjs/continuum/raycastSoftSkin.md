[PhysJS Reference](../../index.md) / [Continuum](index.md) / raycastSoftSkin

# raycastSoftSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin-query.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-skin-query.ts#L58)

**Usage**

```ts
raycastSoftSkin(skin, origin, direction, maxDistance)
```

Closest double-sided surface crossing. A ray from inside returns the exit.

## Import

```ts
import { raycastSoftSkin } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function raycastSoftSkin(skin: SoftSkin, origin: NumericInput, direction: NumericInput, maxDistance?: number): SoftSkinHit | undefined
```

## See Also

[`projectSoftSkin`](projectSoftSkin.md) · [`SoftSkinHit`](SoftSkinHit.md) · [`SoftSkinProjection`](SoftSkinProjection.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin-query.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-skin-query.ts#L58)

<!-- END GENERATED -->
