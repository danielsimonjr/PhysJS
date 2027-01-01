[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseTriangleShellResponse

# SparseTriangleShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:167`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/triangle-shell.ts#L167)

**Usage**

```ts
interface SparseTriangleShellResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SparseTriangleShellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseTriangleShellResponse
```

## Public Members

<a id="member-tangent"></a>
- `tangent: CsrMatrix` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `elements: TriangleShellResult[]` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-elastic"></a>
- `elastic: number` — Integrated elastic energy in J. Diagnostic in the Chrono 10 convention.
<a id="member-slopereactions"></a>
- `slopeReactions: Float64Array<ArrayBufferLike>` — Support moments on the shell, in N m about the specified boundary edge directions.
<a id="member-sloperotations"></a>
- `slopeRotations: Float64Array<ArrayBufferLike>` — Actual constant face rotations from rest about the prescribed slope axes, in radians.

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L167`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/triangle-shell.ts#L167)

<!-- END GENERATED -->
