[PhysJS Reference](../../index.md) / [World](index.md) / setDensity

# setDensity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1212`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1212)

**Usage**

```ts
setDensity(world, handle, density, options)
```

Recompute mass properties and reject edits that unbalance a compound unless `updateMass` is false.

## Import

```ts
import { setDensity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setDensity(world: World, handle: ColliderHandle, density: number, options?: MassUpdateOptions): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1212`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1212)

<!-- END GENERATED -->
