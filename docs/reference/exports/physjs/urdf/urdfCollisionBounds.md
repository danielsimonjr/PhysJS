[PhysJS Reference](../../index.md) / [URDF](index.md) / urdfCollisionBounds

# urdfCollisionBounds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:692`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/urdf.ts#L692)

**Usage**

```ts
urdfCollisionBounds(robot, name)
```

Union of current collider bounds on the robot or one physical body. Welded names select their owner. Empty geometry has no bounds.

## Import

```ts
import { urdfCollisionBounds } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function urdfCollisionBounds(robot: UrdfRobot, name?: string): Aabb | undefined
```

## See Also

[`importUrdf`](importUrdf.md) · [`UrdfContactMaterial`](UrdfContactMaterial.md) · [`urdfLinkPose`](urdfLinkPose.md) · [`UrdfNode`](UrdfNode.md) · [`UrdfOptions`](UrdfOptions.md) · [`UrdfPose`](UrdfPose.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L692`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/urdf.ts#L692)

<!-- END GENERATED -->
