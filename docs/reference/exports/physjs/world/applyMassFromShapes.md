[PhysJS Reference](../../index.md) / [World](index.md) / applyMassFromShapes

# applyMassFromShapes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1161`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L1161)

**Usage**

```ts
applyMassFromShapes(world, body)
```

Recompute a body's mass properties (and automatic mass frame, if enabled) from its attached colliders.

## Import

```ts
import { applyMassFromShapes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyMassFromShapes(world: World, body: BodyHandle): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1161`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L1161)

<!-- END GENERATED -->
