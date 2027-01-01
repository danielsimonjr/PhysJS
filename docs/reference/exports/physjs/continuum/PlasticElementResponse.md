[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticElementResponse

# PlasticElementResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:138`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/plastic.ts#L138)

**Usage**

```ts
type PlasticElementResponse
```

Plastic response of one element. Bricks and quadratic tetrahedra also report each integration point.

## Import

```ts
import type { PlasticElementResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type PlasticElementResponse =
  | (Extract<PlasticHistory, { type: 'truss' }> &
      PlasticStress & {
        strain: number;
        elasticStrain: number;
        stress: number;
        force: number;
      })
  | (PointResponse & { readonly points?: readonly PointResponse[] });
```

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticHistory`](PlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L138`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/plastic.ts#L138)

<!-- END GENERATED -->
