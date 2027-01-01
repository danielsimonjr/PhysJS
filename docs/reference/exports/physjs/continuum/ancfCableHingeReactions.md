[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableHingeReactions

# ancfCableHingeReactions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-hinges.ts:72`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-hinges.ts#L72)

**Usage**

```ts
ancfCableHingeReactions(c)
```

Read one row per branch pair after a converged step or static solve. The joint has no intrinsic moment and permits independent rotations.

## Import

```ts
import { ancfCableHingeReactions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCableHingeReactions(c: Cable): AncfCableHingeReaction[]
```

## See Also

[`AncfCableHinge`](AncfCableHinge.md) · [`AncfCableHingeReaction`](AncfCableHingeReaction.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-hinges.ts#L72`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-hinges.ts#L72)

<!-- END GENERATED -->
