[PhysJS Reference](../../index.md) / [Core Types](index.md) / JointAxisMotor

# JointAxisMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/joint.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/joint.ts#L11)

**Usage**

```ts
interface JointAxisMotor
```

A bounded speed command or implicit spring-damper for one coordinate.

## Import

```ts
import type { JointAxisMotor } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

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
- `readonly model?: "force" | "acceleration"` — Acceleration gains are scaled by the row effective mass. Defaults to force.

## See Also

[`JointAxisControl`](JointAxisControl.md) · [`JointAxisControls`](JointAxisControls.md) · [`JointDescriptor`](JointDescriptor.md) · [`JointHandle`](JointHandle.md) · [`JointRecord`](JointRecord.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/joint.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/joint.ts#L11)

<!-- END GENERATED -->
