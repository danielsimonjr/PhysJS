[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingBeamElement

# WarpingBeamElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:70`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/warping-frame.ts#L70)

**Usage**

```ts
interface WarpingBeamElement
```

Open section with uniform ordinary data. Each center is an offset from the node line along the member's local Y and Z directions.

## Import

```ts
import type { WarpingBeamElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingBeamElement
```

## Public Members

<a id="member-warpingconstant"></a>
- `readonly warpingConstant: number` — Sectorial second moment Cw (m⁶), normalized for uncoupled warping.
<a id="member-endwarping"></a>
- `readonly endWarping?: WarpingEndSection` — Optional variation of the sectorial mode, rigidity and inertia.
<a id="member-warpingmass"></a>
- `readonly warpingMass?: number` — Sectorial mass per length in kg m³. Defaults to density × Cw. Set zero to omit axial warping inertia.
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Node indices from the start to the end of the member.
<a id="member-shear"></a>
- `readonly shear: number` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — Young's modulus and shear modulus, in Pa.
<a id="member-area"></a>
- `readonly area: number` — *Unverified: no doc comment*
<a id="member-massinterpolation"></a>
- `readonly massInterpolation?: "chrono-10" | "elastic"` — Match elastic fields by default. The optional Chrono 10 mass convention is restricted to uniform centered, axis-aligned Timoshenko sections.
<a id="member-up"></a>
- `readonly up: readonly number[]` — A vector toward local +Y, projected onto the cross section.
<a id="member-shearrigidity"></a>
- `readonly shearRigidity?: readonly number[]` — Effective transverse stiffnesses [κy GA, κz GA] in N along the local Y and Z directions. Omit to retain Euler–Bernoulli bending.
<a id="member-elasticangle"></a>
- `readonly elasticAngle?: number` — Right-handed orientation of the elastic Y,Z axes about local +X in radians. Offsets remain in the member reference axes.
<a id="member-shearcoupling"></a>
- `readonly shearCoupling?: number` — Symmetric off-diagonal of the transverse stiffness matrix in the elastic axes (N). Requires shearRigidity.
<a id="member-iyz"></a>
- `readonly iyz?: number` — Signed product of area ∫ y z dA about the elastic center (m⁴). The corresponding off-diagonal bending rigidity is −E iyz.
<a id="member-iy"></a>
- `readonly iy: number` — Area moments about the elastic Y and Z axes, and torsion constant, in m⁴.
<a id="member-iz"></a>
- `readonly iz: number` — *Unverified: no doc comment*
<a id="member-torsion"></a>
- `readonly torsion: number` — *Unverified: no doc comment*
<a id="member-elasticcenter"></a>
- `readonly elasticCenter?: readonly number[]` — Elastic and shear center offsets from the reference line, local [Y, Z] in m. Both require shearRigidity. Default [0, 0].
<a id="member-shearcenter"></a>
- `readonly shearCenter?: readonly number[]` — *Unverified: no doc comment*
<a id="member-masscenter"></a>
- `readonly massCenter?: readonly number[]` — Mass center relative to the reference line, local [Y, Z] in m. The default location is [0, 0]. A prismatic member without shearRigidity uses shear-rigid bending with rotary inertia (Rayleigh beam).
<a id="member-massinertia"></a>
- `readonly massInertia?: readonly number[]` — Centroidal line inertias [Jyy,Jzz] about the mass axes (kg m). Defaults to density times [iy,iz].
<a id="member-massangle"></a>
- `readonly massAngle?: number` — Mass-axis angle about local +X in radians. Defaults to elasticAngle.
<a id="member-massproduct"></a>
- `readonly massProduct?: number` — Signed centroidal product ∫ ρ y z dA in the mass axes (kg m). Defaults to density times iyz, or zero with explicit massInertia.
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
- Source [`functions/src/continuum/warping-frame.ts#L70`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/warping-frame.ts#L70)

<!-- END GENERATED -->
