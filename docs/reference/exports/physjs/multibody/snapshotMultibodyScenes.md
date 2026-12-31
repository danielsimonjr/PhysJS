[PhysJS Reference](../../index.md) / [Multibody](index.md) / snapshotMultibodyScenes

# snapshotMultibodyScenes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/checkpoint.ts:321`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/multibody/checkpoint.ts#L321)

**Usage**

```ts
snapshotMultibodyScenes(scenes, options)
```

Store the complete rigid world with a coordinated reduced state. Pass all mechanisms in stable order and the same active joints and shaft network.

## Import

```ts
import { snapshotMultibodyScenes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function snapshotMultibodyScenes(scenes: readonly MultibodyScene[], options?: MultibodyCheckpointOptions): ArrayBuffer
```

## See Also

[`MultibodyCheckpointOptions`](MultibodyCheckpointOptions.md) · [`restoreMultibodyScenes`](restoreMultibodyScenes.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/checkpoint.ts#L321`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/multibody/checkpoint.ts#L321)

<!-- END GENERATED -->
