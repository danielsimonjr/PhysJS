[PhysJS Reference](../../index.md) / [Collision](index.md) / MotionWaypoint

# MotionWaypoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/prescribed-motion.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/prescribed-motion.ts#L20)

**Usage**

```ts
interface MotionWaypoint
```

A knot of a piecewise linear pivot or rotation-vector offset. Fraction zero is implicit with zero offset. Include the endpoint at one.

## Import

```ts
import type { MotionWaypoint } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface MotionWaypoint
```

## Public Members

<a id="member-fraction"></a>
- `readonly fraction: number` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: NumericInput` — *Unverified: no doc comment*

## See Also

[`MotionProfile`](MotionProfile.md) · [`MotionTrajectory`](MotionTrajectory.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md) · [`castRayOnShape`](castRayOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/prescribed-motion.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/prescribed-motion.ts#L20)

<!-- END GENERATED -->
