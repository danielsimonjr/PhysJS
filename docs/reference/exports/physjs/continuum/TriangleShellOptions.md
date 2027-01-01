[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellOptions

# TriangleShellOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:73`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/triangle-shell.ts#L73)

**Usage**

```ts
interface TriangleShellOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TriangleShellOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TriangleShellOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly TriangleShellNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly TriangleShellElement[]` — *Unverified: no doc comment*
<a id="member-loadassembly"></a>
- `readonly loadAssembly?: "chrono-10" | "consistent"` — Scatter distributed loads to the face vertices (default) or reproduce the active-only local indexing of ChLoad in Chrono 10.
<a id="member-edgeloads"></a>
- `readonly edgeLoads?: readonly TriangleShellEdgeLoad[]` — Distributed boundary forces in N/m.
<a id="member-slopes"></a>
- `readonly slopes?: readonly TriangleShellSlope[]` — Prescribed tangent planes on stationary exterior edges.
<a id="member-formulation"></a>
- `readonly formulation?: TriangleShellFormulation` — Defaults to variational.
<a id="member-massmodel"></a>
- `readonly massModel?: "consistent" | "lumped"` — Lump one third of each face's mass on each vertex by default.
<a id="member-gravity"></a>
- `readonly gravity?: Vec` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping, per second.

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L73`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/triangle-shell.ts#L73)

<!-- END GENERATED -->
