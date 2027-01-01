[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellElement

# TriangleShellElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/triangle-shell.ts#L60)

**Usage**

```ts
type TriangleShellElement
```

An isotropic face or an ordered layup, from bottom to top.

## Import

```ts
import type { TriangleShellElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type TriangleShellElement = Face &
  (
    | {
        readonly thickness: number;
        readonly density: number;
        readonly young: number;
        readonly poisson: number;
      }
    | { readonly layers: readonly TriangleShellLayer[] }
  );
```

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/triangle-shell.ts#L60)

<!-- END GENERATED -->
