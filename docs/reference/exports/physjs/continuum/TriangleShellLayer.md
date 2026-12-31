[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellLayer

# TriangleShellLayer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/triangle-shell.ts#L46)

**Usage**

```ts
type TriangleShellLayer
```

Kirchhoff–Love layers have no transverse shear deformation.

## Import

```ts
import type { TriangleShellLayer } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type TriangleShellLayer = Omit<ShellLayer, 'shear13' | 'shear23'>;
```

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/triangle-shell.ts#L46)

<!-- END GENERATED -->
