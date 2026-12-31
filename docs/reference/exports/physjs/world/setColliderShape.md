[PhysJS Reference](../../index.md) / [World](index.md) / setColliderShape

# setColliderShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1497`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1497)

**Usage**

```ts
setColliderShape(world, handle, shape)
```

Replace just the shape of a live collider, preserving its local pose.

## Import

```ts
import { setColliderShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setColliderShape(world: World, handle: ColliderHandle, shape: ShapeDescriptor): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1497`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1497)

<!-- END GENERATED -->
