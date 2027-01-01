[PhysJS Reference](../../index.md) / [Core Types](index.md) / JointEventThresholds

# JointEventThresholds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/joint.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/joint.ts#L35)

**Usage**

```ts
interface JointEventThresholds
```

Non-destructive joint event thresholds stored on a joint.

## Import

```ts
import type { JointEventThresholds } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointEventThresholds
```

## Public Members

<a id="member-forcethreshold"></a>
- `readonly forceThreshold?: number` — Inclusive reaction force threshold in newtons (>= 0). Omit to disable.
<a id="member-torquethreshold"></a>
- `readonly torqueThreshold?: number` — Inclusive reaction torque threshold in newton-metres (>= 0). Omit to disable.

## See Also

[`JointAxisControl`](JointAxisControl.md) · [`JointAxisControls`](JointAxisControls.md) · [`JointAxisMotor`](JointAxisMotor.md) · [`JointConstraintTuning`](JointConstraintTuning.md) · [`JointDescriptor`](JointDescriptor.md) · [`JointHandle`](JointHandle.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/joint.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/joint.ts#L35)

<!-- END GENERATED -->
