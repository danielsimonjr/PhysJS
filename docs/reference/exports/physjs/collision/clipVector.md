[PhysJS Reference](../../index.md) / [Collision](index.md) / clipVector

# clipVector

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/planes.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/planes.ts#L106)

**Usage**

```ts
clipVector(vector, planes)
```

Remove inward velocity once per active plane, in the order used by solvePlanes.

## Import

```ts
import { clipVector } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function clipVector(vector: NumericInput, planes: readonly { readonly normal: NumericInput; readonly push: number; readonly clipVelocity?: boolean; }[]): number[]
```

## See Also

[`CollisionPlane`](CollisionPlane.md) · [`PlaneSolverResult`](PlaneSolverResult.md) · [`SolvedPlane`](SolvedPlane.md) · [`solvePlanes`](solvePlanes.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/planes.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/planes.ts#L106)

<!-- END GENERATED -->
