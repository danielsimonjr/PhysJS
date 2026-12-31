[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepMultibodyScenes

# stepMultibodyScenes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:236`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/scene.ts#L236)

**Usage**

```ts
stepMultibodyScenes(scenes, dt, options)
```

Advance all listed mechanisms and their common world once, atomically.

## Import

```ts
import { stepMultibodyScenes } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function stepMultibodyScenes(scenes: readonly MultibodySceneEntry[], dt: number, options?: MultibodyScenesOptions): MultibodySceneContact[]
```

## See Also

[`createMultibodyScene`](createMultibodyScene.md) · [`MultibodyScene`](MultibodyScene.md) · [`MultibodySceneContact`](MultibodySceneContact.md) · [`MultibodySceneEntry`](MultibodySceneEntry.md) · [`MultibodySceneOptions`](MultibodySceneOptions.md) · [`MultibodyScenesOptions`](MultibodyScenesOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L236`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/scene.ts#L236)

<!-- END GENERATED -->
