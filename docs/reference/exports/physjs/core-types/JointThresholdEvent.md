[PhysJS Reference](../../index.md) / [Core Types](index.md) / JointThresholdEvent

# JointThresholdEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/events.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/events.ts#L55)

**Usage**

```ts
interface JointThresholdEvent
```

A joint reaction met or exceeded its configured force or torque threshold.

## Import

```ts
import type { JointThresholdEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointThresholdEvent
```

## Public Members

<a id="member-type"></a>
- `readonly type: "jointThreshold"` — *Unverified: no doc comment*
<a id="member-joint"></a>
- `readonly joint: JointHandle` — *Unverified: no doc comment*
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — *Unverified: no doc comment*
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number` — Constraint reaction force magnitude in newtons.
<a id="member-torque"></a>
- `readonly torque: number` — Constraint reaction torque magnitude in newton-metres.
<a id="member-substep"></a>
- `readonly substep?: number` — One-based first qualifying substep when emitted from a multi-substep step (note: `stepContinuous` emits per impact slice, like `contactForce`).

## See Also

[`BodyEvent`](BodyEvent.md) · [`ContactForceEvent`](ContactForceEvent.md) · [`HitEvent`](HitEvent.md) · [`PairEvent`](PairEvent.md) · [`PhysicsEvent`](PhysicsEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/events.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/events.ts#L55)

<!-- END GENERATED -->
