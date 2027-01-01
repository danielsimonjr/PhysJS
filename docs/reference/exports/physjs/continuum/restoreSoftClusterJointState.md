[PhysJS Reference](../../index.md) / [Continuum](index.md) / restoreSoftClusterJointState

# restoreSoftClusterJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-joint.ts:256`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-cluster-joint.ts#L256)

**Usage**

```ts
restoreSoftClusterJointState(joint, input)
```

Restore a matching world, soft body and controls before restoring this history. Omit cache to discard the warm start while retaining winding.

## Import

```ts
import { restoreSoftClusterJointState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function restoreSoftClusterJointState(joint: SoftClusterJoint, input: SoftClusterJointState): void
```

## See Also

[`addSoftClusterJoint`](addSoftClusterJoint.md) · [`getSoftClusterJointControl`](getSoftClusterJointControl.md) · [`getSoftClusterJointState`](getSoftClusterJointState.md) · [`isSoftClusterJointLive`](isSoftClusterJointLive.md) · [`removeSoftClusterJoint`](removeSoftClusterJoint.md) · [`setSoftClusterJointLimits`](setSoftClusterJointLimits.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-joint.ts#L256`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-cluster-joint.ts#L256)

<!-- END GENERATED -->
