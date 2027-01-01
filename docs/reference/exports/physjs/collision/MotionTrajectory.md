[PhysJS Reference](../../index.md) / [Collision](index.md) / MotionTrajectory

# MotionTrajectory

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/prescribed-motion.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/prescribed-motion.ts#L26)

**Usage**

```ts
interface MotionTrajectory
```

Add a prescribed offset to either or both constant-rate channels.

## Import

```ts
import type { MotionTrajectory } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MotionTrajectory
```

## Public Members

<a id="member-linear"></a>
- `readonly linear?: MotionProfile` — World pivot offset in metres.
<a id="member-angular"></a>
- `readonly angular?: MotionProfile` — Offset in world rotation-vector coordinates, in radians.
<a id="member-linearwaypoints"></a>
- `readonly linearWaypoints?: readonly MotionWaypoint[]` — Alternative to linear, allowing abrupt changes in pivot velocity.
<a id="member-angularwaypoints"></a>
- `readonly angularWaypoints?: readonly MotionWaypoint[]` — Alternative to angular, allowing abrupt changes in rotation-vector rate.

## See Also

[`MotionProfile`](MotionProfile.md) · [`MotionWaypoint`](MotionWaypoint.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/prescribed-motion.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/prescribed-motion.ts#L26)

<!-- END GENERATED -->
