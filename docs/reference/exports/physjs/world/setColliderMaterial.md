[PhysJS Reference](../../index.md) / [World](index.md) / setColliderMaterial

# setColliderMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1027`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L1027)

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
function setColliderMaterial(world: World, handle: ColliderHandle, material: Partial<Record<MaterialFieldName, number>>): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1027`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L1027)

<!-- END GENERATED -->
