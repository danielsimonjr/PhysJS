[PhysJS Reference](../../index.md) / [Continuum](index.md) / triangleShellLoadResponse

# triangleShellLoadResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:565`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/triangle-shell.ts#L565)

**Usage**

```ts
triangleShellLoadResponse(s, u)
```

Additional nodal forces from follower pressures and edge loads. The tangent is d(force)/du. Dead pressures, gravity and point loads remain in s.load.

## Import

```ts
import { triangleShellLoadResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function triangleShellLoadResponse(s: TriangleShell, u?: Float64Array): { force: Float64Array<ArrayBufferLike>; tangent: number[][]; }
```

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L565`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/triangle-shell.ts#L565)

<!-- END GENERATED -->
