[PhysJS Reference](../../index.md) / [Continuum](index.md) / closestAncfCablePair

# closestAncfCablePair

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-distance.ts:161`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-distance.ts#L161)

**Usage**

```ts
closestAncfCablePair(m, first, second)
```

Nearest pair of centerline locations on two selected sets of spans.

## Import

```ts
import { closestAncfCablePair } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function closestAncfCablePair(m: Model, first: readonly number[], second: readonly number[]): { a: { element: number; parameter: number; position: number[]; }; b: { element: number; parameter: number; position: number[]; }; distance: number; }
```

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-distance.ts#L161`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-distance.ts#L161)

<!-- END GENERATED -->
