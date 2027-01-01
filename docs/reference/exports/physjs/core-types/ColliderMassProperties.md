[PhysJS Reference](../../index.md) / [Core Types](index.md) / ColliderMassProperties

# ColliderMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L100)

**Usage**

```ts
interface ColliderMassProperties
```

Fixed mass properties in the collider's own geometry frame.

## Import

```ts
import type { ColliderMassProperties } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ColliderMassProperties
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — Mass in kilograms.
<a id="member-centroid"></a>
- `readonly centroid?: NumericInput` — Centre of mass in metres, relative to the shape origin. Defaults to zero.
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — One polar moment in 2D or three principal moments in 3D, in kg m².
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Orientation of the principal axes within the shape, [w,x,y,z] in 3D only.

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderRecord`](ColliderRecord.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L100)

<!-- END GENERATED -->
