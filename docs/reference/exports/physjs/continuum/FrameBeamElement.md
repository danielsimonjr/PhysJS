[PhysJS Reference](../../index.md) / [Continuum](index.md) / FrameBeamElement

# FrameBeamElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/frame.ts#L87)

**Usage**

```ts
interface FrameBeamElement
```

Conventional frame member with a consistent kinetic interpolation.

## Import

```ts
import type { FrameBeamElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FrameBeamElement
```

## Public Members

<a id="member-massinterpolation"></a>
- `readonly massInterpolation?: "chrono-10" | "elastic"` — Match elastic fields by default. The optional Chrono 10 mass convention is restricted to uniform centered, axis-aligned Timoshenko sections.
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Node indices from the start to the end of the member.
<a id="member-up"></a>
- `readonly up: readonly number[]` — A vector toward local +Y, projected onto the cross section.
<a id="member-endsection"></a>
- `readonly endSection?: Partial<BeamSectionProperties>` — Overrides at the end. Rigidities, line inertias and center offsets vary linearly, as do the angles in radians. Requires shearRigidity at the start.
<a id="member-young"></a>
- `readonly young: number` — Young's modulus and shear modulus, in Pa.
<a id="member-shear"></a>
- `readonly shear: number` — *Unverified: no doc comment*
<a id="member-shearrigidity"></a>
- `readonly shearRigidity?: readonly number[]` — Effective transverse stiffnesses [κy GA, κz GA] in N along the local Y and Z directions. Omit to retain Euler–Bernoulli bending.
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-area"></a>
- `readonly area: number` — *Unverified: no doc comment*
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

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`fpmShapeFunctions`](fpmShapeFunctions.md) · [`Frame`](Frame.md) · [`frameEnergy`](frameEnergy.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/frame.ts#L87)

<!-- END GENERATED -->
