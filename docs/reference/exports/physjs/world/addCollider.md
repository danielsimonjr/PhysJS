[PhysJS Reference](../../index.md) / [World](index.md) / addCollider

# addCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:735`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L735)

**Usage**

```ts
addCollider(world, body, descriptor)
```

Attach one shape. A mass-bearing collider replaces explicit mass and inertia on a dynamic body.

## Import

```ts
import { addCollider } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addCollider(world: World, body: BodyHandle, descriptor: ColliderDescriptor): ColliderHandle
```

## See Also

[`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md) · [`getColliderContactSkin`](getColliderContactSkin.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L735`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L735)

<!-- END GENERATED -->
