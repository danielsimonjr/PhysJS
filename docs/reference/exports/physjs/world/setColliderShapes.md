[PhysJS Reference](../../index.md) / [World](index.md) / setColliderShapes

# setColliderShapes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1333`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1333)

**Usage**

```ts
setColliderShapes(world, edits)
```

Change multiple shapes atomically, validating the final balance of each affected body. Pair event history survives until the next step.

## Import

```ts
import { setColliderShapes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setColliderShapes(world: World, edits: readonly ColliderShapeEdit[]): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1333`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1333)

<!-- END GENERATED -->
