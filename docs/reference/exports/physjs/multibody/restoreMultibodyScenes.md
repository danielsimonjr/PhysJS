[PhysJS Reference](../../index.md) / [Multibody](index.md) / restoreMultibodyScenes

# restoreMultibodyScenes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/checkpoint.ts:335`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/checkpoint.ts#L335)

**Usage**

```ts
restoreMultibodyScenes(scenes, data, options)
```

Restore trusted bytes into matching preassembled objects. Rejects topology changes before updating the world, any mechanism or shared reactions.

## Import

```ts
import { restoreMultibodyScenes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function restoreMultibodyScenes(scenes: readonly MultibodyScene[], data: ArrayBuffer | Uint8Array, options?: MultibodyCheckpointOptions): void
```

## See Also

[`MultibodyCheckpointOptions`](MultibodyCheckpointOptions.md) · [`snapshotMultibodyScenes`](snapshotMultibodyScenes.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/checkpoint.ts#L335`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/checkpoint.ts#L335)

<!-- END GENERATED -->
