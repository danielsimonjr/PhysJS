[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepMultibodyScene

# stepMultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:201`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/scene.ts#L201)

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
- Source [`functions/src/multibody/scene.ts#L201`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/scene.ts#L201)

<!-- END GENERATED -->
