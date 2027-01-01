[PhysJS Reference](../../index.md) / [Core Types](index.md) / JointAxisMotor

# JointAxisMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/joint.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/joint.ts#L11)

**Usage**

```ts
interface JointAxisMotor
```

A bounded speed command or implicit spring-damper for one coordinate.

## Import

```ts
import type { JointAxisMotor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointAxisMotor
```

## Public Members

<a id="member-target"></a>
- `readonly target?: number` — Metres or radians. Requires positive stiffness.
<a id="member-speed"></a>
- `readonly speed?: number` — Metres per second or radians per second. Defaults to zero for a position drive.
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-maxeffort"></a>
- `readonly maxEffort: number` — Physical force (N) or torque (N m) cap for this motor alone.
<a id="member-model"></a>
- `readonly model?: "acceleration" | "force"` — Acceleration gains are scaled by the row effective mass. Defaults to force.

## See Also

[`JointAxisControl`](JointAxisControl.md) · [`JointAxisControls`](JointAxisControls.md) · [`JointConstraintTuning`](JointConstraintTuning.md) · [`JointDescriptor`](JointDescriptor.md) · [`JointEventThresholds`](JointEventThresholds.md) · [`JointHandle`](JointHandle.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/joint.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/joint.ts#L11)

<!-- END GENERATED -->
