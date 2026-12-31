[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableHingeReactions

# ancfCableHingeReactions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-hinges.ts:66`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-hinges.ts#L66)

**Usage**

```ts
ancfCableHingeReactions(c)
```

Read one row per branch pair after a converged step or static solve. The joint has no intrinsic moment and permits independent rotations.

## Import

```ts
import { ancfCableHingeReactions } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ancfCableHingeReactions(c: Cable): AncfCableHingeReaction[]
```

## See Also

[`AncfCableHinge`](AncfCableHinge.md) · [`AncfCableHingeReaction`](AncfCableHingeReaction.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-hinges.ts#L66`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-hinges.ts#L66)

<!-- END GENERATED -->
