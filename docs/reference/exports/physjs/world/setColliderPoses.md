[PhysJS Reference](../../index.md) / [World](index.md) / setColliderPoses

# setColliderPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1462`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/colliders.ts#L1462)

**Usage**

```ts
setColliderPoses(world, edits)
```

Change collider poses together while retaining the current geometry. Each transform refers to the world before any mass frame changes.

## Import

```ts
import { setColliderPoses } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setColliderPoses(world: World, edits: readonly ColliderPoseEdit[]): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1462`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/colliders.ts#L1462)

<!-- END GENERATED -->
