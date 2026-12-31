[PhysJS Reference](../../index.md) / [Collision](index.md) / clipVector

# clipVector

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/planes.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/planes.ts#L106)

**Usage**

```ts
clipVector(vector, planes)
```

Remove inward velocity once per active plane, in the order used by solvePlanes.

## Import

```ts
import { clipVector } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function clipVector(vector: NumericInput, planes: readonly { readonly normal: NumericInput; readonly push: number; readonly clipVelocity?: boolean; }[]): number[]
```

## See Also

[`CollisionPlane`](CollisionPlane.md) · [`PlaneSolverResult`](PlaneSolverResult.md) · [`SolvedPlane`](SolvedPlane.md) · [`solvePlanes`](solvePlanes.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/planes.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/planes.ts#L106)

<!-- END GENERATED -->
