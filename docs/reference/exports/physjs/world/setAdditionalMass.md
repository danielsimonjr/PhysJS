[PhysJS Reference](../../index.md) / [World](index.md) / setAdditionalMass

# setAdditionalMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1127`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1127)

**Usage**

```ts
setAdditionalMass(world, body, value)
```

Add to collider-derived mass. Zero clears the addition. A number preserves the radius of gyration. Full properties are in the authored body frame.

## Import

```ts
import { setAdditionalMass } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setAdditionalMass(world: World, body: BodyHandle, value: number | ColliderMassProperties): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1127`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1127)

<!-- END GENERATED -->
