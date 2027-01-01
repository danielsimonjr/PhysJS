[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticResponse

# PlasticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:149`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/plastic.ts#L149)

**Usage**

```ts
interface PlasticResponse
```

Assembled response of the dense plasticity model.

## Import

```ts
import type { PlasticResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlasticResponse
```

## Public Members

<a id="member-elastic"></a>
- `elastic: number` — Recoverable elastic energy, stored hardening energy and accumulated dissipation in J.
<a id="member-hardening"></a>
- `hardening: number` — *Unverified: no doc comment*
<a id="member-dissipated"></a>
- `dissipated: number` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `tangent: number[][]` — Consistent tangent at the trial displacement for the committed history.
<a id="member-elements"></a>
- `elements: PlasticElementResponse[]` — *Unverified: no doc comment*

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L149`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/plastic.ts#L149)

<!-- END GENERATED -->
