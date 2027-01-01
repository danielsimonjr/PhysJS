[PhysJS Reference](../../index.md) / [Collision](index.md) / MotionWaypoint

# MotionWaypoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/prescribed-motion.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/prescribed-motion.ts#L20)

**Usage**

```ts
interface MotionWaypoint
```

A knot of a piecewise linear pivot or rotation-vector offset. Fraction zero is implicit with zero offset. Include the endpoint at one.

## Import

```ts
import type { MotionWaypoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MotionWaypoint
```

## Public Members

<a id="member-fraction"></a>
- `readonly fraction: number` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: NumericInput` — *Unverified: no doc comment*

## See Also

[`MotionProfile`](MotionProfile.md) · [`MotionTrajectory`](MotionTrajectory.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/prescribed-motion.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/prescribed-motion.ts#L20)

<!-- END GENERATED -->
