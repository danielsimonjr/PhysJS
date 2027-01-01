[PhysJS Reference](../../index.md) / [Continuum](index.md) / closestAncfCablePair

# closestAncfCablePair

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-distance.ts:161`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-distance.ts#L161)

**Usage**

```ts
closestAncfCablePair(m, first, second)
```

Nearest pair of centerline locations on two selected sets of spans.

## Import

```ts
import { closestAncfCablePair } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function closestAncfCablePair(m: Model, first: readonly number[], second: readonly number[]): { a: { element: number; parameter: number; position: number[]; }; b: { element: number; parameter: number; position: number[]; }; distance: number; }
```

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-distance.ts#L161`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-distance.ts#L161)

<!-- END GENERATED -->
