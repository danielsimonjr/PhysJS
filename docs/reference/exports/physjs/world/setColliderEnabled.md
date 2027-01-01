[PhysJS Reference](../../index.md) / [World](index.md) / setColliderEnabled

# setColliderEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:987`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L987)

**Usage**

```ts
setColliderEnabled(world, handle, enabled)
```

Temporarily exclude a collider from contacts and queries, retaining its mass.

## Import

```ts
import { setColliderEnabled } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setColliderEnabled(world: World, handle: ColliderHandle, enabled: boolean): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L987`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L987)

<!-- END GENERATED -->
