[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellNode

# TriangleShellNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/triangle-shell.ts#L40)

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
- Source [`functions/src/continuum/triangle-shell.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/triangle-shell.ts#L40)

<!-- END GENERATED -->
