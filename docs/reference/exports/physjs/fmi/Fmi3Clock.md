[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Clock

# Fmi3Clock

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/schedule.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/schedule.ts#L22)

**Usage**

```ts
interface Fmi3Clock
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3Clock } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3Clock
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-reference"></a>
- `readonly reference: number` — *Unverified: no doc comment*
<a id="member-causality"></a>
- `readonly causality: "input" | "output"` — *Unverified: no doc comment*
<a id="member-priority"></a>
- `readonly priority: number` — *Unverified: no doc comment*
<a id="member-kind"></a>
- `readonly kind: "fixed" | "constant" | "tunable" | "changing" | "countdown" | "triggered"` — *Unverified: no doc comment*
<a id="member-period"></a>
- `readonly period?: number` — *Unverified: no doc comment*
<a id="member-shift"></a>
- `readonly shift: number` — *Unverified: no doc comment*
<a id="member-grid"></a>
- `readonly grid?: { readonly period: bigint; readonly shift: bigint; readonly resolution: bigint; }` — Exact periodic grid when the XML declares counters.

## See Also

[`Fmi3Activation`](Fmi3Activation.md) · [`Fmi3Interval`](Fmi3Interval.md) · [`Fmi3ScheduleDescription`](Fmi3ScheduleDescription.md) · [`Fmi3ScheduledExecution`](Fmi3ScheduledExecution.md) · [`Fmi3ScheduledSession`](Fmi3ScheduledSession.md) · [`Fmi3ScheduleSettings`](Fmi3ScheduleSettings.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/schedule.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/schedule.ts#L22)

<!-- END GENERATED -->
