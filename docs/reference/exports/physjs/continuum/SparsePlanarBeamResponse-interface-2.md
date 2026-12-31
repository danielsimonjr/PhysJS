[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparsePlanarBeamResponse

# SparsePlanarBeamResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:111`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/planar-beam.ts#L111)

**Usage**

```ts
interface SparsePlanarBeamResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SparsePlanarBeamResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparsePlanarBeamResponse
```

## Public Members

<a id="member-tangent"></a>
- `tangent: CsrMatrix` — Full Cartesian tangent with fixed rows and columns included.
<a id="member-elements"></a>
- `elements: PlanarBeamResult[]` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-elastic"></a>
- `elastic: number` — Stored elastic energy in J.

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeam`](PlanarBeam.md) · [`PlanarBeamElement`](PlanarBeamElement.md) · [`PlanarBeamNode`](PlanarBeamNode.md) · [`PlanarBeamOptions`](PlanarBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L111`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/planar-beam.ts#L111)

<!-- END GENERATED -->
