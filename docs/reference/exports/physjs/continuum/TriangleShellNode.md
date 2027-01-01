[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellNode

# TriangleShellNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/triangle-shell.ts#L40)

**Usage**

```ts
interface TriangleShellNode
```

Three translation coordinates per vertex.

## Import

```ts
import type { TriangleShellNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TriangleShellNode
```

## Public Members

<a id="member-prescribed"></a>
- `readonly prescribed?: Vec` — Displacement targets in metres on restrained axes.
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Zero displacement on each selected Cartesian axis.
<a id="member-mass"></a>
- `readonly mass?: number` — Additional lumped mass in kg.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Persistent applied force in N.

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/triangle-shell.ts#L40)

<!-- END GENERATED -->
