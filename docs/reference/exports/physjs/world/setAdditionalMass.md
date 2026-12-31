[PhysJS Reference](../../index.md) / [World](index.md) / setAdditionalMass

# setAdditionalMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:983`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/world/colliders.ts#L983)

**Usage**

```ts
setAdditionalMass(world, body, value)
```

Add to collider-derived mass. Zero clears the addition. A number preserves the radius of gyration. Full properties are in the authored body frame.

## Import

```ts
import { setAdditionalMass } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setAdditionalMass(world: World, body: BodyHandle, value: number | ColliderMassProperties): void
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L983`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/world/colliders.ts#L983)

<!-- END GENERATED -->
