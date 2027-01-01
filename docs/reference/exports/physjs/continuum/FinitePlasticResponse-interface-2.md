[PhysJS Reference](../../index.md) / [Continuum](index.md) / FinitePlasticResponse

# FinitePlasticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/finite-plastic.ts#L119)

**Usage**

```ts
interface FinitePlasticResponse
```

Energy and assembled response of a finite plasticity model.

## Import

```ts
import type { FinitePlasticResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FinitePlasticResponse
```

## Public Members

<a id="member-elastic"></a>
- `elastic: number` — Reference-volume energies in J. Their sum is an incremental potential only for associated flow with reference-volume weighting.
<a id="member-hardening"></a>
- `hardening: number` — *Unverified: no doc comment*
<a id="member-dissipated"></a>
- `dissipated: number` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — Nodal internal forces using the model's selected volume.
<a id="member-tangent"></a>
- `tangent: number[][]` — Derivative of internal forces. Generally nonsymmetric under current-volume weighting or non-associated flow.
<a id="member-elements"></a>
- `elements: FinitePlasticElementResponse[]` — *Unverified: no doc comment*

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/finite-plastic.ts#L119)

<!-- END GENERATED -->
