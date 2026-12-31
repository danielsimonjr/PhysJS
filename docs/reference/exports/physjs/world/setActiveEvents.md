[PhysJS Reference](../../index.md) / [World](index.md) / setActiveEvents

# setActiveEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:906`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L906)

**Usage**

```ts
setActiveEvents(world, handle, mask)
```

Replace the collision and force event subscriptions without waking a body or changing the current contacts. Pass undefined to restore defaults.

## Import

```ts
import { setActiveEvents } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setActiveEvents(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L906`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/colliders.ts#L906)

<!-- END GENERATED -->
