[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseAncfShell

# SparseAncfShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:190`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell.ts#L190)

**Usage**

```ts
interface SparseAncfShell
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SparseAncfShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseAncfShell
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-ancf-shell"` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Diagonal of the consistent inertia, including gradients.
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-surfaces"></a>
- `readonly surfaces: readonly Field[]` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-family"></a>
- `readonly family: "3423" | "3443" | "3833" | "3843"` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly AncfShellPanel[]` — *Unverified: no doc comment*
<a id="member-loadassembly"></a>
- `readonly loadAssembly: "consistent" | "chrono-10"` — *Unverified: no doc comment*
<a id="member-spherecontact"></a>
- `readonly sphereContact?: ShellSphereState` — *Unverified: no doc comment*
<a id="member-bricks"></a>
- `readonly bricks?: readonly AncfBrickCell[]` — For 3843 the elements array contains only the exterior faces.
<a id="member-massmatrix"></a>
- `readonly massMatrix: CsrMatrix` — Full generalized inertia when massModel is consistent, including constrained rows and curvature coupling.
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-dofspernode"></a>
- `readonly dofsPerNode: 12 | 6 | 9` — *Unverified: no doc comment*
<a id="member-shellnodes"></a>
- `readonly shellNodes: number` — Number of ANCF nodes. Six coordinates per sphere follow all shell blocks.
<a id="member-totalmass"></a>
- `readonly totalMass: number` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-followerpressure"></a>
- `readonly followerPressure: Float64Array<ArrayBufferLike>` — Uniform midsurface pressure per panel in Pa.
<a id="member-previousfollowerpressure"></a>
- `readonly previousFollowerPressure: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-surfacescale"></a>
- `readonly surfaceScale: Float64Array<ArrayBufferLike>` — One target multiplier per entry of surfaceLoads.
<a id="member-previoussurfacescale"></a>
- `readonly previousSurfaceScale: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-surfacerows"></a>
- `readonly surfaceRows: readonly (readonly number[])[]` — *Unverified: no doc comment*

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L190`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell.ts#L190)

<!-- END GENERATED -->
