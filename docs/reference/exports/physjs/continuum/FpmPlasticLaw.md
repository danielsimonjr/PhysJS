[PhysJS Reference](../../index.md) / [Continuum](index.md) / FpmPlasticLaw

# FpmPlasticLaw

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-fpm-stations.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/beam-fpm-stations.ts#L17)

**Usage**

```ts
interface FpmPlasticLaw
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { FpmPlasticLaw } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FpmPlasticLaw
```

## Public Members

<a id="member-historyrule"></a>
- `readonly historyRule: "converged" | "velocity-predictor"` — *Unverified: no doc comment*
<a id="member-start"></a>
- `readonly start: { yield: number[]; hardening: number[]; kinematicHardening: number[]; offset: number; }` — *Unverified: no doc comment*
<a id="member-end"></a>
- `readonly end: { yield: number[]; hardening: number[]; kinematicHardening: number[]; offset: number; }` — *Unverified: no doc comment*
<a id="member-count"></a>
- `readonly count: number` — *Unverified: no doc comment*

## See Also

[`FpmPlasticStation`](FpmPlasticStation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-fpm-stations.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/beam-fpm-stations.ts#L17)

<!-- END GENERATED -->
