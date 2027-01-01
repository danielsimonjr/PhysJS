[PhysJS Reference](../../index.md) / [Continuum](index.md) / FpmWarpingElement

# FpmWarpingElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/warping-frame.ts#L89)

**Usage**

```ts
interface FpmWarpingElement
```

General reference-line stiffness and inertia with a normalized, independent sectorial mode. Supply endWarping to taper that mode.

## Import

```ts
import type { FpmWarpingElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FpmWarpingElement
```

## Public Members

<a id="member-formulation"></a>
- `readonly formulation?: "equilibrated"` — Equilibrate five section resultants for the prescribed cubic twist.
<a id="member-young"></a>
- `readonly young: number` — Young's modulus for the sectorial strain, Pa.
<a id="member-warpingconstant"></a>
- `readonly warpingConstant: number` — Sectorial second moment in m⁶.
<a id="member-endwarping"></a>
- `readonly endWarping?: WarpingEndSection` — Optional variation of the sectorial mode, rigidity and inertia.
<a id="member-warpingmass"></a>
- `readonly warpingMass: number` — Sectorial mass per length in kg m³. Zero omits axial warping inertia.
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-massmatrix"></a>
- `readonly massMatrix: Matrix` — Symmetric 6x6 line inertia in [v, omega] order. Includes first moments and rotational inertia about the reference line, not the centroid.
<a id="member-endsection"></a>
- `readonly endSection?: Partial<FpmBeamSection>` — Linearly interpolate matrix entries. Omitted matrices remain constant.
<a id="member-up"></a>
- `readonly up: readonly number[]` — *Unverified: no doc comment*
<a id="member-rigiditymatrix"></a>
- `readonly rigidityMatrix: Matrix` — Symmetric positive definite 6x6, mapping axial strain, two engineering shears, twist rate and Y,Z curvatures to N,Vy,Vz,T,My,Mz.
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

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md) · [`SparseWarpingFrame`](SparseWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/warping-frame.ts#L89)

<!-- END GENERATED -->
