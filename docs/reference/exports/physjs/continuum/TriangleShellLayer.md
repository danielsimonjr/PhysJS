[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellLayer

# TriangleShellLayer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/triangle-shell.ts#L46)

**Usage**

```ts
type TriangleShellLayer
```

Kirchhoff–Love layers have no transverse shear deformation.

## Import

```ts
import type { TriangleShellLayer } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type TriangleShellLayer = Omit<ShellLayer, 'shear13' | 'shear23'>;
```

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/triangle-shell.ts#L46)

<!-- END GENERATED -->
