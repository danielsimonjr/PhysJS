[PhysJS Reference](../../index.md) / [World](index.md) / setAdditionalMass

# setAdditionalMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:983`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L983)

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

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L983`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/colliders.ts#L983)

<!-- END GENERATED -->
