[PhysJS Reference](../../index.md) / [World](index.md) / setActiveCollisionTypes

# setActiveCollisionTypes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:871`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L871)

**Usage**

```ts
setActiveCollisionTypes(world, handle, mask)
```

Change the attached body pairs accepted by this collider. Pass undefined to clear its explicit mask. Existing touching pairs transition on the next step.

## Import

```ts
import { setActiveCollisionTypes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setActiveCollisionTypes(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L871`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L871)

<!-- END GENERATED -->
