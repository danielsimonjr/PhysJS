[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseFinitePlasticResponse

# SparseFinitePlasticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:132`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/finite-plastic.ts#L132)

**Usage**

```ts
interface SparseFinitePlasticResponse
```

Assembled plastic response with a sparse tangent matrix.

## Import

```ts
import type { SparseFinitePlasticResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseFinitePlasticResponse
```

## Public Members

<a id="member-tangent"></a>
- `tangent: CsrMatrix` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `elements: FinitePlasticElementResponse[]` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — Nodal internal forces using the model's selected volume.
<a id="member-elastic"></a>
- `elastic: number` — Reference-volume energies in J. Their sum is an incremental potential only for associated flow with reference-volume weighting.
<a id="member-hardening"></a>
- `hardening: number` — *Unverified: no doc comment*
<a id="member-dissipated"></a>
- `dissipated: number` — *Unverified: no doc comment*

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L132`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/finite-plastic.ts#L132)

<!-- END GENERATED -->
