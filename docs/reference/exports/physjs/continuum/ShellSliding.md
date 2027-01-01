[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellSliding

# ShellSliding

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-sliding.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-sliding.ts#L11)

**Usage**

```ts
interface ShellSliding
```

Finite sliding contact after complete local decohesion.

## Import

```ts
import type { ShellSliding } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSliding
```

## Public Members

<a id="member-friction"></a>
- `readonly friction: number` — Coulomb coefficient. Zero selects frictionless sliding.
<a id="member-memory"></a>
- `readonly memory?: "elastic" | "one-step"` — Retain elastic traction across increments (default), or use only the latest relative displacement, as in Chrono 10 SMC OneStep.
<a id="member-neighbors"></a>
- `readonly neighbors?: readonly number[]` — Other top faces onto which a released point may slide, by panel index.

## See Also

[`ShellSlidingPoint`](ShellSlidingPoint.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-sliding.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-sliding.ts#L11)

<!-- END GENERATED -->
