[PhysJS Reference](../../index.md) / [World](index.md) / addColliders

# addColliders

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:705`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L705)

**Usage**

```ts
addColliders(world, body, descriptors)
```

Attach a set of shapes atomically. Its combined mass must keep the body's centre and principal axes.

## Import

```ts
import { addColliders } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addColliders(world: World, body: BodyHandle, descriptors: readonly ColliderDescriptor[]): ColliderHandle[]
```

## See Also

[`addCollider`](addCollider.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md) · [`getColliderContactSkin`](getColliderContactSkin.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L705`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L705)

<!-- END GENERATED -->
