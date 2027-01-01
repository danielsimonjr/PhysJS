[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterJointOptions

# SoftClusterJointOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-joint.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-joint.ts#L44)

**Usage**

```ts
type SoftClusterJointOptions
```

Anchor, joint type and axis controls for a soft cluster joint.

## Import

```ts
import type { SoftClusterJointOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SoftClusterJointOptions = AnchorOptions &
  (
    | { readonly type: 'spherical' }
    | ({ readonly type: 'revolute' } & HingeControl)
    | ({ readonly type: 'fixed' } & Frames)
    | ({
        readonly type: 'hinge';
        readonly axis: NumericInput;
        readonly axisB?: NumericInput;
      } & HingeControl)
    | ({ readonly type: 'prismatic'; readonly axis: NumericInput } & Frames & JointAxisControl)
    | { readonly type: 'distance'; readonly restLength: number }
    | { readonly type: 'rope'; readonly maxLength: number }
    | {
        readonly type: 'spring';
        readonly correction?: never;
        readonly restLength: number;
        readonly stiffness: number;
        readonly damping?: number;
      }
  );
```

## See Also

[`addSoftClusterJoint`](addSoftClusterJoint.md) · [`getSoftClusterJointControl`](getSoftClusterJointControl.md) · [`getSoftClusterJointState`](getSoftClusterJointState.md) · [`isSoftClusterJointLive`](isSoftClusterJointLive.md) · [`removeSoftClusterJoint`](removeSoftClusterJoint.md) · [`restoreSoftClusterJointState`](restoreSoftClusterJointState.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-joint.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-joint.ts#L44)

<!-- END GENERATED -->
