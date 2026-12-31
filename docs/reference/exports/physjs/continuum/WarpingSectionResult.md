[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingSectionResult

# WarpingSectionResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:663`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/warping-frame.ts#L663)

**Usage**

```ts
interface WarpingSectionResult
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { WarpingSectionResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingSectionResult
```

## Public Members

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

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L663`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/warping-frame.ts#L663)

<!-- END GENERATED -->
