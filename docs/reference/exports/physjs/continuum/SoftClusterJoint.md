[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterJoint

# SoftClusterJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-joint.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-joint.ts#L67)

**Usage**

```ts
interface SoftClusterJoint
```

Connection from a soft cluster to a rigid body or another cluster.

## Import

```ts
import type { SoftClusterJoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterJoint
```

## Public Members

<a id="member-cluster"></a>
- `readonly cluster: SoftCluster` — *Unverified: no doc comment*
<a id="member-target"></a>
- `readonly target: SoftCluster | BodyHandle` — *Unverified: no doc comment*
<a id="member-options"></a>
- `readonly options: SoftClusterJointOptions` — Immutable initial local descriptor, in the owning world's dimension.

## See Also

[`addSoftClusterJoint`](addSoftClusterJoint.md) · [`getSoftClusterJointControl`](getSoftClusterJointControl.md) · [`getSoftClusterJointState`](getSoftClusterJointState.md) · [`isSoftClusterJointLive`](isSoftClusterJointLive.md) · [`removeSoftClusterJoint`](removeSoftClusterJoint.md) · [`restoreSoftClusterJointState`](restoreSoftClusterJointState.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-joint.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-joint.ts#L67)

<!-- END GENERATED -->
