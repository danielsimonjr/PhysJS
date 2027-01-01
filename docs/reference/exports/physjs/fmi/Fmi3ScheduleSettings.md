[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3ScheduleSettings

# Fmi3ScheduleSettings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/schedule.ts:150`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/schedule.ts#L150)

**Usage**

```ts
interface Fmi3ScheduleSettings
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3ScheduleSettings } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3ScheduleSettings
```

## Public Members

<a id="member-observe"></a>
- `readonly observe?: readonly string[]` — Variables sampled after every completed partition.
<a id="member-maxactivations"></a>
- `readonly maxActivations?: number` — Limit on partition calls in one runUntil.
<a id="member-intervals"></a>
- `readonly intervals?: Readonly<Record<string, number>>` — Initial intervals of externally tunable or fixed periodic clocks.
<a id="member-starttime"></a>
- `readonly startTime?: number` — *Unverified: no doc comment*
<a id="member-stoptime"></a>
- `readonly stopTime?: number` — *Unverified: no doc comment*
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — *Unverified: no doc comment*
<a id="member-structuralparameters"></a>
- `readonly structuralParameters?: Readonly<Record<string, bigint>>` — Override UInt64 structural parameters in configuration mode before initialization.
<a id="member-parameters"></a>
- `readonly parameters?: Readonly<Record<string, Fmi3Value | Fmi3Array>>` — *Unverified: no doc comment*
<a id="member-inputs"></a>
- `readonly inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>` — *Unverified: no doc comment*

## See Also

[`Fmi3Activation`](Fmi3Activation.md) · [`Fmi3Clock`](Fmi3Clock.md) · [`Fmi3Interval`](Fmi3Interval.md) · [`Fmi3ScheduleDescription`](Fmi3ScheduleDescription.md) · [`Fmi3ScheduledExecution`](Fmi3ScheduledExecution.md) · [`Fmi3ScheduledSession`](Fmi3ScheduledSession.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/schedule.ts#L150`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/schedule.ts#L150)

<!-- END GENERATED -->
