[PhysJS Reference](../../index.md) / [World](index.md) / setColliderContactSkin

# setColliderContactSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:967`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L967)

**Usage**

```ts
setColliderContactSkin(world, handle, distance)
```

Set the physical stand-off in metres without changing geometry or mass. Wake existing and newly supported bodies and retire only this collider's caches.

## Import

```ts
import { setColliderContactSkin } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setColliderContactSkin(world: World, handle: ColliderHandle, distance: number): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L967`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L967)

<!-- END GENERATED -->
