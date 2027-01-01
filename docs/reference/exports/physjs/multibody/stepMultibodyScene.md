[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepMultibodyScene

# stepMultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:201`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/scene.ts#L201)

**Usage**

```ts
stepMultibodyScene(scene, dt, options)
```

Advance one mechanism and its rigid surroundings.

## Import

```ts
import { stepMultibodyScene } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepMultibodyScene(scene: MultibodyScene, dt: number, options?: MultibodySceneOptions): MultibodyContact[]
```

## See Also

[`createMultibodyScene`](createMultibodyScene.md) · [`MultibodyScene`](MultibodyScene.md) · [`MultibodySceneContact`](MultibodySceneContact.md) · [`MultibodySceneEntry`](MultibodySceneEntry.md) · [`MultibodySceneOptions`](MultibodySceneOptions.md) · [`MultibodyScenesOptions`](MultibodyScenesOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L201`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/scene.ts#L201)

<!-- END GENERATED -->
