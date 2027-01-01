[PhysJS Reference](../../index.md) / [Core Types](index.md) / JointConstraintTuning

# JointConstraintTuning

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/joint.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/types/joint.ts#L43)

**Usage**

```ts
interface JointConstraintTuning
```

Soft constraint spring tuning stored on a joint.

## Import

```ts
import type { JointConstraintTuning } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointConstraintTuning
```

## Public Members

<a id="member-hertz"></a>
- `readonly hertz: number` — Constraint spring frequency in Hz (>= 0).
<a id="member-dampingratio"></a>
- `readonly dampingRatio?: number` — Dimensionless damping ratio (>= 0). Defaults to 2 when omitted.

## See Also

[`JointAxisControl`](JointAxisControl.md) · [`JointAxisControls`](JointAxisControls.md) · [`JointAxisMotor`](JointAxisMotor.md) · [`JointDescriptor`](JointDescriptor.md) · [`JointEventThresholds`](JointEventThresholds.md) · [`JointHandle`](JointHandle.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/joint.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/types/joint.ts#L43)

<!-- END GENERATED -->
