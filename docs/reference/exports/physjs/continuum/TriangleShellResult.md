[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellResult

# TriangleShellResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:141`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/triangle-shell.ts#L141)

**Usage**

```ts
interface TriangleShellResult
```

Midplane strain, curvature and laminate resultants in the reference surface axes.

## Import

```ts
import type { TriangleShellResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TriangleShellResult
```

## Public Members

<a id="member-normal"></a>
- `readonly normal: number[]` — Unit normal in current world axes.
<a id="member-angles"></a>
- `readonly angles: number[]` — Signed dihedral angle opposite each corner in radians, zero on free edges.
<a id="member-strain"></a>
- `readonly strain: number[]` — Green membrane strains xx, yy and engineering xy.
<a id="member-curvature"></a>
- `readonly curvature: number[]` — Curvature changes xx, yy and engineering twist, in 1/m.
<a id="member-membrane"></a>
- `readonly membrane: number[]` — Membrane force per length, N/m.
<a id="member-moment"></a>
- `readonly moment: number[]` — Bending and twisting moments per length, N.
<a id="member-layers"></a>
- `readonly layers: readonly ShellLayerResponse[]` — *Unverified: no doc comment*

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L141`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/triangle-shell.ts#L141)

<!-- END GENERATED -->
