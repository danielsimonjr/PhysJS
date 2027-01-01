[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftElasticReport

# SoftElasticReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-elastic.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-elastic.ts#L120)

**Usage**

```ts
interface SoftElasticReport
```

Results of the last coupled finite-element sweep.

## Import

```ts
import type { SoftElasticReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftElasticReport
```

## Public Members

<a id="member-body"></a>
- `readonly body: number` — *Unverified: no doc comment*
<a id="member-method"></a>
- `readonly method: "dense" | "pcg"` — *Unverified: no doc comment*
<a id="member-freedofs"></a>
- `readonly freeDofs: number` — *Unverified: no doc comment*
<a id="member-iterations"></a>
- `readonly iterations: number` — *Unverified: no doc comment*
<a id="member-relativeresidual"></a>
- `readonly relativeResidual: number` — *Unverified: no doc comment*
<a id="member-converged"></a>
- `readonly converged: boolean` — *Unverified: no doc comment*
<a id="member-energy"></a>
- `readonly energy: number` — Elastic energy at the beginning of the step in J.

## See Also

[`setSoftElasticity`](setSoftElasticity.md) · [`softCellResponse`](softCellResponse.md) · [`SoftElasticity`](SoftElasticity.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-elastic.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-elastic.ts#L120)

<!-- END GENERATED -->
