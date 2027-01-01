[PhysJS Reference](../../index.md) / [World](index.md) / setColliderMass

# setColliderMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1262`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1262)

**Usage**

```ts
setColliderMass(world, handle, value)
```

Override a solid collider's mass. A number derives inertia from its geometry. An object supplies the local centroid and principal moments as well. Use setColliderShapes for simultaneous compound edits or setDensity to reset.

## Import

```ts
import { setColliderMass } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setColliderMass(world: World, handle: ColliderHandle, value: NonNullable<ColliderDescriptor["massOverride"]>): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1262`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1262)

<!-- END GENERATED -->
