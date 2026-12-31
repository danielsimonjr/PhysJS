[PhysJS Reference](../../index.md) / [Continuum](index.md) / WagnerBeamElement

# WagnerBeamElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/wagner-frame.ts#L30)

**Usage**

```ts
interface WagnerBeamElement
```

Straight, centered, doubly symmetric member with a normalized sectorial mode.

## Import

```ts
import type { WagnerBeamElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WagnerBeamElement
```

## Public Members

<a id="member-polarfourthmoment"></a>
- `readonly polarFourthMoment: number` — Integral of (y² + z²)² dA about the member line, in m⁶.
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
<a id="member-iy"></a>
- `readonly iy: number` — Area moments about the elastic Y and Z axes, and torsion constant, in m⁴.
<a id="member-iz"></a>
- `readonly iz: number` — *Unverified: no doc comment*
<a id="member-torsion"></a>
- `readonly torsion: number` — *Unverified: no doc comment*
<a id="member-warpingconstant"></a>
- `readonly warpingConstant: number` — Sectorial second moment Cw (m⁶), normalized for uncoupled warping.
<a id="member-endwarping"></a>
- `readonly endWarping?: WarpingEndSection` — Optional variation of the sectorial mode, rigidity and inertia.
<a id="member-warpingmass"></a>
- `readonly warpingMass?: number` — Sectorial mass per length in kg m³. Defaults to density × Cw. Set zero to omit axial warping inertia.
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

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/wagner-frame.ts#L30)

<!-- END GENERATED -->
