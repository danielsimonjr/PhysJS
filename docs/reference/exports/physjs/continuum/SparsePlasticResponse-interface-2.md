[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparsePlasticResponse

# SparsePlasticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:161`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/plastic.ts#L161)

**Usage**

```ts
interface SparsePlasticResponse
```

Assembled response of the sparse plasticity model.

## Import

```ts
import type { SparsePlasticResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparsePlasticResponse
```

## Public Members

<a id="member-tangent"></a>
- `tangent: CsrMatrix` — Consistent full tangent at the trial state, including supported axes.
<a id="member-elements"></a>
- `elements: PlasticElementResponse[]` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-elastic"></a>
- `elastic: number` — Recoverable elastic energy, stored hardening energy and accumulated dissipation in J.
<a id="member-hardening"></a>
- `hardening: number` — *Unverified: no doc comment*
<a id="member-dissipated"></a>
- `dissipated: number` — *Unverified: no doc comment*

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L161`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/plastic.ts#L161)

<!-- END GENERATED -->
