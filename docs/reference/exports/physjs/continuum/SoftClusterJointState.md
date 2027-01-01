[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterJointState

# SoftClusterJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-joint.ts:75`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster-joint.ts#L75)

**Usage**

```ts
interface SoftClusterJointState
```

History external to the world, in addition to the live motor and limits.

## Import

```ts
import type { SoftClusterJointState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterJointState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle?: number` — Last accepted unwrapped angle, only on continuous angular joints.
<a id="member-cache"></a>
- `readonly cache?: { readonly step: number; readonly dt: number; readonly linear: readonly number[]; readonly angular: readonly number[]; readonly axis: number; }` — World-space impulse on B at the common point, plus signed free-axis impulse.

## See Also

[`addSoftClusterJoint`](addSoftClusterJoint.md) · [`getSoftClusterJointControl`](getSoftClusterJointControl.md) · [`getSoftClusterJointState`](getSoftClusterJointState.md) · [`isSoftClusterJointLive`](isSoftClusterJointLive.md) · [`removeSoftClusterJoint`](removeSoftClusterJoint.md) · [`restoreSoftClusterJointState`](restoreSoftClusterJointState.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-joint.ts#L75`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster-joint.ts#L75)

<!-- END GENERATED -->
