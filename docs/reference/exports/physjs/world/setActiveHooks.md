[PhysJS Reference](../../index.md) / [World](index.md) / setActiveHooks

# setActiveHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1007`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1007)

**Usage**

```ts
setActiveHooks(world, handle, mask)
```

Change the pair filter subscriptions. A different decision can wake a resting contact.

## Import

```ts
import { setActiveHooks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setActiveHooks(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1007`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1007)

<!-- END GENERATED -->
