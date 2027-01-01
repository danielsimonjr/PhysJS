[PhysJS Reference](../../index.md) / [Continuum](index.md) / splitSoftRope

# splitSoftRope

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-rope-split.ts:147`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-rope-split.ts#L147)

**Usage**

```ts
splitSoftRope(s, edge, options?)
```

Split a free interior node of a strand, sharing its mass and velocity between the two ends. Keep the old indices and append the duplicate. Both strands remain in the same SoftBody, with independent springs and shape matching. Return null if neither endpoint meets the minimum element count on each side.

## Import

```ts
import { splitSoftRope } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function splitSoftRope(s: SoftBody, edge: number, options?: { readonly minPiece?: number; }): SoftRopeSplit | null
```

## See Also

[`SoftRopeSplit`](SoftRopeSplit.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-rope-split.ts#L147`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-rope-split.ts#L147)

<!-- END GENERATED -->
