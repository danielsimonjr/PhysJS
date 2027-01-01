[PhysJS Reference](../../index.md) / [Collision](index.md) / MotionTangents

# MotionTangents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/cubic-motion.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/cubic-motion.ts#L21)

**Usage**

```ts
interface MotionTangents
```

Derivatives at the start and end with respect to the normalized sweep fraction. Omitted channels follow the constant-rate path.

## Import

```ts
import type { MotionTangents } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MotionTangents
```

## Public Members

<a id="member-linear"></a>
- `readonly linear?: readonly [NumericInput, NumericInput]` — World pivot derivatives in metres per unit fraction.
<a id="member-angular"></a>
- `readonly angular?: readonly [NumericInput, NumericInput]` — Derivatives of the world rotation vector, planar or spatial, in radians per unit fraction. For non-collinear 3D rotation vectors these differ from angular velocity.

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`BodyOverlapOptions`](BodyOverlapOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/cubic-motion.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/cubic-motion.ts#L21)

<!-- END GENERATED -->
