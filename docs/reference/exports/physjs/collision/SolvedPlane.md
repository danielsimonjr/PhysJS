[PhysJS Reference](../../index.md) / [Collision](index.md) / SolvedPlane

# SolvedPlane

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/planes.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/planes.ts#L18)

**Usage**

```ts
type SolvedPlane
```

Collision plane with the solver response for that plane.

## Import

```ts
import type { SolvedPlane } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type SolvedPlane<P extends CollisionPlane = CollisionPlane> = Omit<
  P,
  'normal' | 'push' | 'pushLimit' | 'clipVelocity'
> & {
  readonly normal: readonly number[];
  /** Accumulated outward correction in metres. */
  readonly push: number;
  readonly pushLimit: number;
  readonly clipVelocity: boolean;
};
```

## See Also

[`clipVector`](clipVector.md) · [`CollisionPlane`](CollisionPlane.md) · [`PlaneSolverResult`](PlaneSolverResult.md) · [`solvePlanes`](solvePlanes.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/planes.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/planes.ts#L18)

<!-- END GENERATED -->
