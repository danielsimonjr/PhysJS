[PhysJS Reference](../../index.md) / [Collision](index.md) / MeshDecompositionOptions

# MeshDecompositionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/decomposition.ts#L39)

**Usage**

```ts
interface MeshDecompositionOptions
```

Controls for decomposing a mesh.

## Import

```ts
import type { MeshDecompositionOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MeshDecompositionOptions
```

## Public Members

<a id="member-mode"></a>
- `readonly mode?: "exact" | "vhacd" | "voxels"` — Decomposition strategy: - `'exact'`: geometric BSP along original mesh planes (default when `resolution` and V-HACD options are omitted). - `'voxels'`: centre-sampled axis-aligned box packing (default when `resolution` is given without V-HACD options). - `'vhacd'`: volumetric hierarchical approximate convex decomposition producing fitted convex hulls.
<a id="member-resolution"></a>
- `readonly resolution?: number` — Supply 1–512 samples across the longest axis for `'voxels'` or `'vhacd'` (defaults to 16 in `'vhacd'`). `'vhacd'` also rejects a grid above 262144 cells, for example equal sides above 64.
<a id="member-concavity"></a>
- `readonly concavity?: number` — Maximum normalized concavity in [0, 1] for `'vhacd'` (default 0.01). Setting this implies `mode: 'vhacd'`.
<a id="member-alpha"></a>
- `readonly alpha?: number` — Balance bias in [0, 1] for `'vhacd'` splitting (default 0.05). Setting this implies `mode: 'vhacd'`.
<a id="member-beta"></a>
- `readonly beta?: number` — Symmetry bias in [0, 1] for `'vhacd'` splitting (default 0.05). Setting this implies `mode: 'vhacd'`.
<a id="member-planedownsampling"></a>
- `readonly planeDownsampling?: number` — Candidate clipping plane downsampling step in [1, 16] for `'vhacd'` (default 4).
<a id="member-convexhulldownsampling"></a>
- `readonly convexHullDownsampling?: number` — Intermediate convex-hull voxel downsampling in [1, 16] for `'vhacd'` (default 4).
<a id="member-maxverticesperhull"></a>
- `readonly maxVerticesPerHull?: number` — Optional upper bound (>= 4) on vertices per fitted convex hull in `'vhacd'`. The reduced hull lies inside the fitted hull and loses volume and mass without an error limit. For example, a box with a bound of 4 keeps at most one third of its volume.
<a id="member-fillmode"></a>
- `readonly fillMode?: VhacdFillMode` — Voxel fill mode for `'vhacd'`: `'flood'` (default) fills every enclosed cavity, `'surface'` keeps only the voxels that the triangles touch (open soups), and `'raycast'` keeps the cavities of a closed mesh and rejects an open mesh.
<a id="member-fixinternaledges"></a>
- `readonly fixInternalEdges?: boolean` — Filter internal face normals against compatible parts on the same body.
<a id="member-density"></a>
- `readonly density?: number` — *Unverified: no doc comment*
<a id="member-contributesmass"></a>
- `readonly contributesMass?: boolean` — *Unverified: no doc comment*
<a id="member-maxconvexhulls"></a>
- `readonly maxConvexHulls?: number` — Fail instead of overfilling a gap when a partition needs more pieces (default 4096). In `'vhacd'` mode this is a budget: splitting stops at the budget, so a piece can keep more than `concavity`. A mesh with more separate components than the budget still fails.
<a id="member-contactforcethreshold"></a>
- `readonly contactForceThreshold?: number` — Force threshold (N). Defaults to zero with CONTACT_FORCE_EVENTS. Otherwise omit to opt out.
<a id="member-hitspeedthreshold"></a>
- `readonly hitSpeedThreshold?: number` — Report impacts faster than this approach speed (m/s). Omit to opt out.
<a id="member-combine"></a>
- `readonly combine?: Partial<Readonly<Record<"adhesion" | "friction" | "poissonRatio" | "restitution" | "rollingFriction" | "rollingResistance" | "spinningFriction" | "youngModulus", "average" | "geometricMean" | "max" | "min" | "multiply">>>` — Optional combination rule per coefficient.
<a id="member-rollingresistance"></a>
- `readonly rollingResistance?: number` — Dimensionless rolling resistance using the larger contact radius. Includes twist in 3D.
<a id="member-rollingfriction"></a>
- `readonly rollingFriction?: number` — Maximum rolling angular impulse per unit normal impulse, metres.
<a id="member-spinningfriction"></a>
- `readonly spinningFriction?: number` — Maximum twisting angular impulse per unit normal impulse, metres.
<a id="member-youngmodulus"></a>
- `readonly youngModulus?: number` — Young's modulus (Pa) for per-collider Chrono Smooth Contact (SMC). Infinity or omitted is rigid.
<a id="member-poissonratio"></a>
- `readonly poissonRatio?: number` — Poisson's ratio in [0, 0.5) for SMC contact compliance. Defaults to 0.3 when SMC is active.
<a id="member-adhesion"></a>
- `readonly adhesion?: number` — Adhesive load (N for 'constant' model) or work of adhesion (J/m^2 for 'dmt' model), >= 0.
<a id="member-usermaterialid"></a>
- `readonly userMaterialId?: number` — Optional application-defined non-negative integer material ID for custom contact mixing callbacks. Defaults to 0.
<a id="member-contactskin"></a>
- `readonly contactSkin?: number` — Outward distance in metres added to physical contacts only. Defaults to zero.
<a id="member-sensor"></a>
- `readonly sensor?: boolean` — Request sensor events instead of force-producing contacts. Defaults to false.
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Include in queries, contacts and overlap events. Defaults to true.
<a id="member-activecollisiontypes"></a>
- `readonly activeCollisionTypes?: number` — Bitwise OR of ActiveCollisionTypes. If either collider sets this field, the pair is detected when either mask accepts the two attached body types. The implicit peer mask in this mode is ActiveCollisionTypes.DEFAULT.
<a id="member-activeevents"></a>
- `readonly activeEvents?: number` — Bitwise OR of ActiveEvents. If either side sets this field, collision transitions require a subscription. Hit-speed reporting is independent.
<a id="member-activehooks"></a>
- `readonly activeHooks?: number` — Bitwise OR of ActiveHooks. Defaults to no pair filter callbacks.
<a id="member-collisiongroups"></a>
- `readonly collisionGroups?: InteractionGroups` — Detection stage. Defaults to all bits set.
<a id="member-solvergroups"></a>
- `readonly solverGroups?: InteractionGroups` — Impulse stage. Defaults to all bits set.
<a id="member-massmodel"></a>
- `readonly massModel?: "core" | "firstVertex" | "full"` — Rounded shapes include the border by default. A planar triangle may instead use the polar moment of the core about its first vertex.
<a id="member-massoverride"></a>
- `readonly massOverride?: number | ColliderMassProperties` — Hold a mass or a full set of inertial properties fixed across shape edits. Overrides the supplied density until setDensity restores uniform material.
<a id="member-surfacevelocity"></a>
- `readonly surfaceVelocity?: NumericInput` — Velocity of the surface in collider-local coordinates, m/s. Only tangential motion drives contact.
<a id="member-friction"></a>
- `readonly friction?: number` — Coulomb friction coefficient, >= 0. Defaults to `MATERIAL_FIELDS.friction`.
<a id="member-restitution"></a>
- `readonly restitution?: number` — Restitution from 0 to 1. Defaults to `MATERIAL_FIELDS.restitution`.

## See Also

[`convexDecomposition`](convexDecomposition.md) · [`ConvexDecompositionOptions`](ConvexDecompositionOptions.md) · [`decomposeMesh`](decomposeMesh.md) · [`decomposePolygon`](decomposePolygon.md) · [`DecompositionOptions`](DecompositionOptions.md) · [`DecompositionVertices`](DecompositionVertices.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/decomposition.ts#L39)

<!-- END GENERATED -->
