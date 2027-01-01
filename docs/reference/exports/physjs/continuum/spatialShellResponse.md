[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialShellResponse

# spatialShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:987`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L987)

**Usage**

```ts
spatialShellResponse(s, displacement?, rotation?, r?, t?, contactStep?)
```

Evaluate the shell response without advancing history. Plastic panels allow the center and the four Gauss stations (r, t = ±1/√3) as query coordinates. Pass contactStep in seconds to evaluate contact damping from the accepted state to a trial pose. Omission gives a static increment.

## Import

```ts
import { spatialShellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialShellResponse(s: SpatialShell, displacement?: Float64Array<ArrayBufferLike>, rotation?: Float64Array<ArrayBufferLike>, r?: number, t?: number, contactStep?: number): SpatialShellResponse
```

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L987`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L987)

<!-- END GENERATED -->
