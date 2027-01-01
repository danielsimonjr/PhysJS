[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellResponse

# TriangleShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:156`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/triangle-shell.ts#L156)

**Usage**

```ts
interface TriangleShellResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TriangleShellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TriangleShellResponse
```

## Public Members

<a id="member-elastic"></a>
- `elastic: number` — Integrated elastic energy in J. Diagnostic in the Chrono 10 convention.
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `tangent: number[][]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `elements: TriangleShellResult[]` — *Unverified: no doc comment*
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
- Source [`functions/src/continuum/triangle-shell.ts#L156`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/triangle-shell.ts#L156)

<!-- END GENERATED -->
