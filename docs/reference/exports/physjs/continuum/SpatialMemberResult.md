[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialMemberResult

# SpatialMemberResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-element.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-element.ts#L35)

**Usage**

```ts
interface SpatialMemberResult
```

Local result for a spatial member.

## Import

```ts
import type { SpatialMemberResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialMemberResult
```

## Public Members

<a id="member-length"></a>
- `length: number` — *Unverified: no doc comment*
<a id="member-strain"></a>
- `strain: number` — Chord extension per length, or the axial strain of the Cosserat midpoint.
<a id="member-cosserat"></a>
- `cosserat?: CosseratResponse` — Material response in the midpoint axes for a Cosserat member.
<a id="member-stations"></a>
- `stations?: SplineStation[]` — Gauss data in increasing span coordinate for a spline. Scalars above and below are arc-length means, except for the integrated twist.
<a id="member-fpmstations"></a>
- `fpmStations?: FpmPlasticStation[]` — Plastic FPM stations in increasing reference coordinate.
<a id="member-axialforce"></a>
- `axialForce: number` — *Unverified: no doc comment*
<a id="member-twist"></a>
- `twist: number` — End B minus end A about the corotated X axis.
<a id="member-torsionmoment"></a>
- `torsionMoment: number` — *Unverified: no doc comment*
<a id="member-axes"></a>
- `axes: number[][]` — Corotating X, Y, Z axes in world space.
<a id="member-localrotations"></a>
- `localRotations: number[][]` — Section rotation vectors at both ends, or relative control rotations for a spline.
<a id="member-endactions"></a>
- `endActions: number[]` — World-frame nodal forces and moments, in element control order.

## See Also

[`SpatialMember`](SpatialMember.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-element.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-element.ts#L35)

<!-- END GENERATED -->
