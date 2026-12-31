[PhysJS Reference](../../index.md) / [World](index.md) / principalCompound

# principalCompound

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:609`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L609)

**Usage**

```ts
principalCompound(world, descriptors)
```

Fit a centre-of-mass frame to authored local transforms. Pass position and rotation to addBody, then attach colliders with addColliders. World is read only for dimensionality. Repeated principal moments have non-unique axes.

## Import

```ts
import { principalCompound } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function principalCompound(world: World, descriptors: readonly ColliderDescriptor[]): PrincipalCompound
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L609`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L609)

<!-- END GENERATED -->
