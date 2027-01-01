[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeMotion

# ShapeMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shape-pair.ts#L47)

**Usage**

```ts
interface ShapeMotion
```

Initial pose and travel over the query interval.

## Import

```ts
import type { ShapeMotion } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapeMotion
```

## Public Members

<a id="member-trajectory"></a>
- `readonly trajectory?: MotionTrajectory` — Prescribed offsets from the constant-rate path. Exclusive with tangents and endRotation.
<a id="member-tangents"></a>
- `readonly tangents?: MotionTangents` — Optional Hermite endpoint derivatives. Exclusive with endRotation.
<a id="member-displacement"></a>
- `readonly displacement?: NumericInput` — Linear travel of the pivot over the full interval, metres.
<a id="member-angulardisplacement"></a>
- `readonly angularDisplacement?: NumericInput` — Total world rotation over the interval, [angle] or axis times angle in radians.
<a id="member-endrotation"></a>
- `readonly endRotation?: NumericInput` — Absolute final orientation for normalized linear interpolation. Exclusive with angularDisplacement.
<a id="member-pivot"></a>
- `readonly pivot?: NumericInput` — Initial centre of rotation in world coordinates. Defaults to position.
<a id="member-shape"></a>
- `readonly shape: ShapeDescriptor` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: NumericInput` — World position, metres. Defaults to the origin.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — [angle] in 2D or a wxyz quaternion in 3D. Defaults to identity.

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shape-pair.ts#L47)

<!-- END GENERATED -->
