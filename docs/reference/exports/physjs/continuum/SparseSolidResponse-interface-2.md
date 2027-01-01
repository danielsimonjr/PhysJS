[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSolidResponse

# SparseSolidResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:208`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L208)

**Usage**

```ts
interface SparseSolidResponse
```

Response of the sparse solid model.

## Import

```ts
import type { SparseSolidResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSolidResponse
```

## Public Members

<a id="member-tangent"></a>
- `tangent: CsrMatrix` — Full Cartesian tangent in N/m, including supported axes.
<a id="member-elastic"></a>
- `elastic: number` — Elastic energy in J. A diagnostic for the Chrono cell frame.
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — Internal forces in N. The energy gradient except in the Chrono cell-frame convention.
<a id="member-elements"></a>
- `elements: SolidElementResponse[]` — *Unverified: no doc comment*

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L208`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L208)

<!-- END GENERATED -->
