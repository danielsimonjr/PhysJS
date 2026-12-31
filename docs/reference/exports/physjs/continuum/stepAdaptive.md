[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepAdaptive

# stepAdaptive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/adaptive.ts:260`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/adaptive.ts#L260)

**Usage**

```ts
stepAdaptive(s, dt, options)
```

Adapt the time step of a nonlinear structure using step doubling. The complete requested interval commits atomically, including plastic flow and cohesive damage.

## Import

```ts
import { stepAdaptive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepAdaptive(s: AdaptiveModel, dt: number, options?: AdaptiveStepOptions): AdaptiveStepReport
```

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/adaptive.ts#L260`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/adaptive.ts#L260)

<!-- END GENERATED -->
