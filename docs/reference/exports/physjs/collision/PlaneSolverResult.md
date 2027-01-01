[PhysJS Reference](../../index.md) / [Collision](index.md) / PlaneSolverResult

# PlaneSolverResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/planes.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/planes.ts#L30)

**Usage**

```ts
interface PlaneSolverResult
```

Corrected displacement and results for the individual collision planes.

## Import

```ts
import type { PlaneSolverResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlaneSolverResult<P extends CollisionPlane = CollisionPlane>
```

## Public Members

<a id="member-delta"></a>
- `readonly delta: number[]` — *Unverified: no doc comment*
<a id="member-iterationcount"></a>
- `readonly iterationCount: number` — Zero-based index of the converged sweep, or 20 if the sweep limit was reached.
<a id="member-planes"></a>
- `readonly planes: readonly SolvedPlane<P>[]` — In input order, retaining metadata such as the mover's collider handles.

## See Also

[`clipVector`](clipVector.md) · [`CollisionPlane`](CollisionPlane.md) · [`SolvedPlane`](SolvedPlane.md) · [`solvePlanes`](solvePlanes.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/planes.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/planes.ts#L30)

<!-- END GENERATED -->
