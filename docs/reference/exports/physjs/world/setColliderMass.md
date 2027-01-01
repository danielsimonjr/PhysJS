[PhysJS Reference](../../index.md) / [World](index.md) / setColliderMass

# setColliderMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1270`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L1270)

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
function setColliderMass(world: World, handle: ColliderHandle, value: NonNullable<ColliderDescriptor['massOverride']>): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1270`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L1270)

<!-- END GENERATED -->
