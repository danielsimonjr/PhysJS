[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticElementResponse

# PlasticElementResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:138`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/plastic.ts#L138)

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
- Source [`functions/src/continuum/plastic.ts#L138`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/plastic.ts#L138)

<!-- END GENERATED -->
