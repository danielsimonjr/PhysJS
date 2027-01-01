[PhysJS Reference](../../index.md) / [Core Types](index.md) / JointAxisControl

# JointAxisControl

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/joint.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/joint.ts#L25)

**Usage**

```ts
interface JointAxisControl
```

Control settings for a single joint axis.

## Import

```ts
import type { JointAxisControl } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointAxisControl
```

## Public Members

<a id="member-motor"></a>
- `readonly motor?: JointAxisMotor` — *Unverified: no doc comment*
<a id="member-limits"></a>
- `readonly limits?: NumericInput` — Lower and upper coordinate stops, in metres or radians.

## See Also

[`JointAxisControls`](JointAxisControls.md) · [`JointAxisMotor`](JointAxisMotor.md) · [`JointConstraintTuning`](JointConstraintTuning.md) · [`JointDescriptor`](JointDescriptor.md) · [`JointEventThresholds`](JointEventThresholds.md) · [`JointHandle`](JointHandle.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/joint.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/joint.ts#L25)

<!-- END GENERATED -->
