[PhysJS Reference](../../index.md) / [World](index.md) / addCollider

# addCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:830`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L830)

**Usage**

```ts
addCollider(world, body, descriptor, options)
```

Attach one shape. A mass-bearing collider replaces explicit mass and inertia on a dynamic body.

## Import

```ts
import { addCollider } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addCollider(world: World, body: BodyHandle, descriptor: ColliderDescriptor, options?: MassUpdateOptions): ColliderHandle
```

## See Also

[`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L830`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L830)

<!-- END GENERATED -->
