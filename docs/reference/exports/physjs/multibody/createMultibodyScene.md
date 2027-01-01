[PhysJS Reference](../../index.md) / [Multibody](index.md) / createMultibodyScene

# createMultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:73`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/scene.ts#L73)

**Usage**

```ts
createMultibodyScene(world, multibody, colliders)
```

Attach body-local collider lists to selected link COM frames in an existing world.

## Import

```ts
import { createMultibodyScene } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createMultibodyScene(world: World, multibody: Multibody, colliders: ReadonlyMap<string, readonly ColliderDescriptor[]>): MultibodyScene
```

## See Also

[`MultibodyScene`](MultibodyScene.md) · [`MultibodySceneContact`](MultibodySceneContact.md) · [`MultibodySceneEntry`](MultibodySceneEntry.md) · [`MultibodySceneOptions`](MultibodySceneOptions.md) · [`MultibodyScenesOptions`](MultibodyScenesOptions.md) · [`stepMultibodyScene`](stepMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L73`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/scene.ts#L73)

<!-- END GENERATED -->
