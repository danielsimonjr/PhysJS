[PhysJS Reference](../../index.md) / [World](index.md) / setColliderMass

# setColliderMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1085`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1085)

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

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1085`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L1085)

<!-- END GENERATED -->
