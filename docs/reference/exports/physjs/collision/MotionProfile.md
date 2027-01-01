[PhysJS Reference](../../index.md) / [Collision](index.md) / MotionProfile

# MotionProfile

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/prescribed-motion.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/prescribed-motion.ts#L9)

**Usage**

```ts
interface MotionProfile
```

A differentiable offset with bounds over the full normalized interval. The caller guarantees both bounds, including between evaluated fractions. The callback must be pure and give zero offset at fraction zero.

## Import

```ts
import type { MotionProfile } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MotionProfile
```

## Public Members

<a id="member-maxspeed"></a>
- `readonly maxSpeed: number` — Upper bound on the norm of the offset derivative.
<a id="member-maxacceleration"></a>
- `readonly maxAcceleration: number` — Upper bound on the norm of the second derivative.
<a id="member-sample"></a>
- `sample(fraction: number): { offset: NumericInput; derivative: NumericInput; }` — Offset from the constant-rate path and its derivative per unit fraction.

## See Also

[`MotionTrajectory`](MotionTrajectory.md) · [`MotionWaypoint`](MotionWaypoint.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/prescribed-motion.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/prescribed-motion.ts#L9)

<!-- END GENERATED -->
