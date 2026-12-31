[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticElementResponse

# PlasticElementResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/plastic.ts#L131)

**Usage**

```ts
type PlasticElementResponse
```

Plastic response of one element. Bricks and quadratic tetrahedra also report each integration point.

## Import

```ts
import type { PlasticElementResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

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
- Source [`functions/src/continuum/plastic.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/plastic.ts#L131)

<!-- END GENERATED -->
