[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseSpatialShellResponse

# sparseSpatialShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:1005`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L1005)

**Usage**

```ts
sparseSpatialShellResponse(s, displacement?, rotation?, r?, t?, contactStep?)
```

Assemble the shell response and sparse tangent matrix without advancing history. With plastic plies, query the center or one of the four Gauss stations. Optional contactStep in seconds enables contact damping for this trial.

## Import

```ts
import { sparseSpatialShellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseSpatialShellResponse(s: SparseSpatialShell, displacement?: Float64Array<ArrayBufferLike>, rotation?: Float64Array<ArrayBufferLike>, r?: number, t?: number, contactStep?: number): SparseSpatialShellResponse
```

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L1005`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L1005)

<!-- END GENERATED -->
