[PhysJS Reference](../../index.md) / [World](index.md) / setColliderMaterial

# setColliderMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1145`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L1145)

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

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1145`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L1145)

<!-- END GENERATED -->
