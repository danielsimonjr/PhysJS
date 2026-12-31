[PhysJS Reference](../../index.md) / [Continuum](index.md) / SolidResponse

# SolidResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/solid.ts#L197)

**Usage**

```ts
interface SolidResponse
```

Response of the dense solid model.

## Import

```ts
import type { SolidResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SolidResponse
```

## Public Members

<a id="member-elastic"></a>
- `elastic: number` — Elastic energy in J. A diagnostic for the Chrono cell frame.
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — Internal forces in N. The energy gradient except in the Chrono cell-frame convention.
<a id="member-tangent"></a>
- `tangent: number[][]` — Derivative of the forces in N/m, or frozen-frame stiffness when requested.
<a id="member-elements"></a>
- `elements: SolidElementResponse[]` — *Unverified: no doc comment*

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/solid.ts#L197)

<!-- END GENERATED -->
