[PhysJS Reference](../../index.md) / [Collision](index.md) / CollisionPlane

# CollisionPlane

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/planes.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/planes.ts#L8)

**Usage**

```ts
interface CollisionPlane
```

A unit normal pointing out of the obstacle. The allowed displacements satisfy dot(normal, delta) >= offset, up to the mover tolerance.

## Import

```ts
import type { CollisionPlane } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CollisionPlane
```

## Public Members

<a id="member-normal"></a>
- `readonly normal: NumericInput` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: number` — *Unverified: no doc comment*
<a id="member-pushlimit"></a>
- `readonly pushLimit?: number` — Maximum correction in metres. Defaults to Infinity.
<a id="member-clipvelocity"></a>
- `readonly clipVelocity?: boolean` — Clip inward velocity after a positive push. Defaults to true.

## See Also

[`clipVector`](clipVector.md) · [`PlaneSolverResult`](PlaneSolverResult.md) · [`SolvedPlane`](SolvedPlane.md) · [`solvePlanes`](solvePlanes.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/planes.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/planes.ts#L8)

<!-- END GENERATED -->
