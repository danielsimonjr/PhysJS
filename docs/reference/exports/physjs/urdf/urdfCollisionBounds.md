[PhysJS Reference](../../index.md) / [URDF](index.md) / urdfCollisionBounds

# urdfCollisionBounds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:693`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf.ts#L693)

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
- Source [`functions/src/urdf.ts#L693`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf.ts#L693)

<!-- END GENERATED -->
