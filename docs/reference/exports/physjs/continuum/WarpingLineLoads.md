[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingLineLoads

# WarpingLineLoads

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/warping-frame.ts#L54)

**Usage**

```ts
interface WarpingLineLoads
```

Independent member loads, including signed endpoint densities.

## Import

```ts
import type { WarpingLineLoads } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingLineLoads
```

## Public Members

<a id="member-forcedensity"></a>
- `readonly forceDensity?: readonly (readonly number[])[]` — Local line forces in N/m at A and B as two [fx,fy,fz] triples.
<a id="member-loadcenter"></a>
- `readonly loadCenter?: readonly number[]` — Constant Y,Z offset (m) for forceDensity. Defaults to the node line.
<a id="member-loadsectorialcoordinate"></a>
- `readonly loadSectorialCoordinate?: number` — Sectorial coordinate at A (m²) at the force application point. An axial load contributes −omega times local mode scale times force density.
<a id="member-torquedensity"></a>
- `readonly torqueDensity?: readonly number[]` — Local distributed torque (N m/m) at ends A and B.
<a id="member-bimomentdensity"></a>
- `readonly bimomentDensity?: readonly number[]` — Local distributed generalized bimoment (N m²/m) at A and B.

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/warping-frame.ts#L54)

<!-- END GENERATED -->
