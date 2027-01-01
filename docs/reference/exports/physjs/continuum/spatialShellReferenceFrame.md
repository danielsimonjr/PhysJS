[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialShellReferenceFrame

# spatialShellReferenceFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:542`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L542)

**Usage**

```ts
spatialShellReferenceFrame(s, element, r?, t?)
```

Query the local directions used by the reference Reissner section before applying any layer angles. Coordinates lie in [-1,1].

## Import

```ts
import { spatialShellReferenceFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialShellReferenceFrame(s: Model, element: number, r?: number, t?: number): ReissnerReferenceFrame
```

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L542`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L542)

<!-- END GENERATED -->
