[PhysJS Reference](../../index.md) / [World](index.md) / setActiveCollisionTypes

# setActiveCollisionTypes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:998`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L998)

**Usage**

```ts
setActiveCollisionTypes(world, handle, mask)
```

Change the attached body pairs accepted by this collider. Pass undefined to clear its explicit mask. Existing touching pairs transition on the next step.

## Import

```ts
import { setActiveCollisionTypes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setActiveCollisionTypes(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L998`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L998)

<!-- END GENERATED -->
