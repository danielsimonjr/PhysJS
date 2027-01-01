[PhysJS Reference](../../index.md) / [URDF](index.md) / importUrdf

# importUrdf

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:431`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/urdf.ts#L431)

**Usage**

```ts
importUrdf(document, options)
```

Import a single connected rigid-link tree, including any mimic offsets.

## Import

```ts
import { importUrdf } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function importUrdf(document: { readonly documentElement: UrdfNode | null; }, options?: UrdfOptions): UrdfRobot
```

## See Also

[`urdfCollisionBounds`](urdfCollisionBounds.md) · [`UrdfContactMaterial`](UrdfContactMaterial.md) · [`urdfLinkPose`](urdfLinkPose.md) · [`UrdfNode`](UrdfNode.md) · [`UrdfOptions`](UrdfOptions.md) · [`UrdfPose`](UrdfPose.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L431`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/urdf.ts#L431)

<!-- END GENERATED -->
