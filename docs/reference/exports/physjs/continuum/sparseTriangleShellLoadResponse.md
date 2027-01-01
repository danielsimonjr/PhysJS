[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseTriangleShellLoadResponse

# sparseTriangleShellLoadResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:572`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/triangle-shell.ts#L572)

**Usage**

```ts
sparseTriangleShellLoadResponse(s, u?)
```

Additional pressures and line loads, with the sparse derivative of their nodal force.

## Import

```ts
import { sparseTriangleShellLoadResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseTriangleShellLoadResponse(s: SparseTriangleShell, u?: Float64Array): { force: Float64Array<ArrayBufferLike>; tangent: CsrMatrix; }
```

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellModes`](sparseTriangleShellModes.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L572`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/triangle-shell.ts#L572)

<!-- END GENERATED -->
