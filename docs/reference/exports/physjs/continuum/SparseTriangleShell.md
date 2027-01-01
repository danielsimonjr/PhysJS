[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseTriangleShell

# SparseTriangleShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:135`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/triangle-shell.ts#L135)

**Usage**

```ts
interface SparseTriangleShell
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SparseTriangleShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseTriangleShell
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-triangle-shell"` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Row-sum mass per vertex in kg.
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly Triangle[]` — *Unverified: no doc comment*
<a id="member-loadassembly"></a>
- `readonly loadAssembly: "consistent" | "chrono-10"` — *Unverified: no doc comment*
<a id="member-massmatrix"></a>
- `readonly massMatrix?: CsrMatrix` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-followerpressure"></a>
- `readonly followerPressure: Float64Array<ArrayBufferLike>` — Target follower pressures in Pa, one per triangle.
<a id="member-previousfollowerpressure"></a>
- `readonly previousFollowerPressure: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-edgescale"></a>
- `readonly edgeScale: Float64Array<ArrayBufferLike>` — Scale factors in edgeLoads order.
<a id="member-slopeangle"></a>
- `readonly slopeAngle: Float64Array<ArrayBufferLike>` — Target boundary rotations in radians, in slopes order.
<a id="member-formulation"></a>
- `readonly formulation: TriangleShellFormulation` — *Unverified: no doc comment*
<a id="member-boundary"></a>
- `readonly boundary: readonly Boundary[]` — *Unverified: no doc comment*
<a id="member-previousedgescale"></a>
- `readonly previousEdgeScale: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previousslopeangle"></a>
- `readonly previousSlopeAngle: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md) · [`sparseTriangleShellModes`](sparseTriangleShellModes.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L135`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/triangle-shell.ts#L135)

<!-- END GENERATED -->
