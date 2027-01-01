[PhysJS Reference](../../index.md) / [Continuum](index.md) / softCellResponse

# softCellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-elastic.ts:178`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-elastic.ts#L178)

**Usage**

```ts
softCellResponse(s, index)
```

Elastic nodal forces, energy and first Piola stress. For the stable law, stress is Kirchhoff and strain is half the left Cauchy-Green increment.

## Import

```ts
import { softCellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softCellResponse(s: SoftBody, index: number): { model: "corotational" | "neo-hookean"; forces: number[][]; energy: number; strain: number[][]; stress: number[][]; firstPiola: number[][]; }
```

## See Also

[`setSoftElasticity`](setSoftElasticity.md) · [`SoftElasticity`](SoftElasticity.md) · [`SoftElasticReport`](SoftElasticReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-elastic.ts#L178`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-elastic.ts#L178)

<!-- END GENERATED -->
