[PhysJS Reference](../../index.md) / [Continuum](index.md) / WagnerSectionResult

# WagnerSectionResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:563`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/wagner-frame.ts#L563)

**Usage**

```ts
interface WagnerSectionResult
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { WagnerSectionResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WagnerSectionResult
```

## Public Members

<a id="member-axialgreenstrain"></a>
- `readonly axialGreenStrain: number` — Green axial strain on the elastic-center line.
<a id="member-wagnertorque"></a>
- `readonly wagnerTorque: number` — Axial-stretch, bending-coupled and finite-twist contribution to total torque in N m.
<a id="member-wagnerbendingmoment"></a>
- `readonly wagnerBendingMoment: readonly number[]` — Nonlinear Wagner bending moment increments [dMy, dMz] about the elastic center, N m.
<a id="member-wagnerbimoment"></a>
- `readonly wagnerBimoment: number` — Nonlinear Wagner bimoment increment from sectorial-polar coupling, N m².
<a id="member-twistrategradient"></a>
- `readonly twistRateGradient: number` — Spatial derivative of the twist rate, θ″ (1/m²).
<a id="member-sectorial"></a>
- `readonly sectorial?: WarpingStation` — Properties and gradient of a tapered sectorial mode.
<a id="member-bimoment"></a>
- `readonly bimoment: number` — Conjugate to a positive-end change of θ′ (N m²). ECw θ″ for a uniform mode.
<a id="member-saintvenanttorque"></a>
- `readonly saintVenantTorque: number` — Torsion resultant of the six-strain law, including coupling (N m).
<a id="member-warpingtorque"></a>
- `readonly warpingTorque: number` — Torque from the sectorial mode, −ECw θ‴ for uniform data, N m.
<a id="member-warpingdisplacement"></a>
- `readonly warpingDisplacement: number` — Axial displacement −ω θ′ at the requested sectorial coordinate (m).
<a id="member-warpingstress"></a>
- `readonly warpingStress: number` — Axial stress from warping alone (Pa), −E ω θ″ for a uniform mode.
<a id="member-shearcentertorque"></a>
- `readonly shearCenterTorque: number` — Total torque about the shear center. moment[0] is about the node line.
<a id="member-equilibratedforce"></a>
- `readonly equilibratedForce: readonly number[]` — Static force and moment on the node line, including distributed loads.
<a id="member-equilibratedmoment"></a>
- `readonly equilibratedMoment: readonly number[]` — *Unverified: no doc comment*
<a id="member-equilibratedtorque"></a>
- `readonly equilibratedTorque: number` — Static torque about the shear center and generalized bimoment.
<a id="member-equilibratedbimoment"></a>
- `readonly equilibratedBimoment: number` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: number[]` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: number[]` — Motion relative to the member frame, m and rad respectively.
<a id="member-rotation"></a>
- `readonly rotation: number[]` — *Unverified: no doc comment*
<a id="member-strain"></a>
- `readonly strain: number[]` — Axial strain and engineering shear strains along Y and Z.
<a id="member-curvature"></a>
- `readonly curvature: number[]` — Twist rate followed by bending curvatures, 1/m.
<a id="member-force"></a>
- `readonly force: number[]` — Axial and shear resultants on the positive X face, N.
<a id="member-moment"></a>
- `readonly moment: number[]` — Torsion and bending resultants on the positive X face, N m.
<a id="member-elasticdensity"></a>
- `readonly elasticDensity: number` — Strain energy per unit unstretched length, J/m.
<a id="member-sheardensity"></a>
- `readonly shearDensity: number` — *Unverified: no doc comment*

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L563`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/wagner-frame.ts#L563)

<!-- END GENERATED -->
