[PhysJS Reference](../../index.md) / [World](index.md) / getColliderPose

# getColliderPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1440`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1440)

**Usage**

```ts
getColliderPose(world, handle)
```

A detached world-space shape and transform for direct geometry queries.

## Import

```ts
import { getColliderPose } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getColliderPose(world: World, handle: ColliderHandle): { shape: ShapeDescriptor; position: number[]; rotation: number[]; }
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1440`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1440)

<!-- END GENERATED -->
