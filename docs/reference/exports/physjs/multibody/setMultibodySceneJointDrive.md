[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodySceneJointDrive

# setMultibodySceneJointDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-joints.ts:135`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/scene-joints.ts#L135)

**Usage**

```ts
setMultibodySceneJointDrive(joint, drive)
```

Replace a hinge or rail drive between steps. Omit to disconnect the actuator.

## Import

```ts
import { setMultibodySceneJointDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setMultibodySceneJointDrive(joint: MultibodySceneJoint, drive?: MultibodyDrive): void
```

## See Also

[`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`MultibodySceneJoint`](MultibodySceneJoint.md) · [`multibodySceneJointState`](multibodySceneJointState.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-joints.ts#L135`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/scene-joints.ts#L135)

<!-- END GENERATED -->
