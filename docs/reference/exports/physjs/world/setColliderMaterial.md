[PhysJS Reference](../../index.md) / [World](index.md) / setColliderMaterial

# setColliderMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1178`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/colliders.ts#L1178)

**Usage**

```ts
setColliderMaterial(world, handle, material)
```

Change a single collider's material without recreating its handle.

## Import

```ts
import { setColliderMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setColliderMaterial(world: World, handle: ColliderHandle, material: Partial<Record<MaterialFieldName, number>> & { readonly userMaterialId?: number; }): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1178`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/colliders.ts#L1178)

<!-- END GENERATED -->
