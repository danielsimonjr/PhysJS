[PhysJS Reference](../../index.md) / [Collision](index.md) / solvePlanes

# solvePlanes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/planes.ts:71`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/planes.ts#L71)

**Usage**

```ts
solvePlanes(targetDelta, planes)
```

Project a desired displacement onto ordered contact planes. Each plane can spend or release its own limited push as later planes change the result. The input planes and displacement are left untouched.

## Import

```ts
import { solvePlanes } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function solvePlanes<P extends CollisionPlane>(targetDelta: NumericInput, planes: readonly P[]): PlaneSolverResult<P>
```

## See Also

[`clipVector`](clipVector.md) · [`CollisionPlane`](CollisionPlane.md) · [`PlaneSolverResult`](PlaneSolverResult.md) · [`SolvedPlane`](SolvedPlane.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/planes.ts#L71`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/planes.ts#L71)

<!-- END GENERATED -->
