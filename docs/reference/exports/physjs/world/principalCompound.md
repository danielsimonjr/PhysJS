[PhysJS Reference](../../index.md) / [World](index.md) / principalCompound

# principalCompound

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:653`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L653)

**Usage**

```ts
principalCompound(world, descriptors)
```

Fit a centre-of-mass frame to authored local transforms. Pass position and rotation to addBody, then attach colliders with addColliders. World is read only for dimensionality. Repeated principal moments have non-unique axes.

## Import

```ts
import { principalCompound } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function principalCompound(world: World, descriptors: readonly ColliderDescriptor[]): PrincipalCompound
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L653`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L653)

<!-- END GENERATED -->
