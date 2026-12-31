[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi3ScheduledExecution

# startFmi3ScheduledExecution

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/schedule.ts:202`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/fmi/schedule.ts#L202)

**Usage**

```ts
startFmi3ScheduledExecution(model, unit, settings)
```

Run one synchronous scheduled-execution FMU, ordering equal-time tasks by ascending priority and XML position. Communication times are absolute.

## Import

```ts
import { startFmi3ScheduledExecution } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function startFmi3ScheduledExecution(model: Fmi3ScheduleDescription, unit: Fmi3ScheduledExecution, settings?: Fmi3ScheduleSettings): { description: Fmi3ScheduleDescription; runUntil: (end: number, triggers?: readonly Fmi3Trigger[]) => Fmi3Activation[]; setInterval: (name: string, h: number) => void; canRestore: boolean; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; readonly time: number; readonly steps: number; readonly ended: boolean; readonly nextTime: number; read(name: string): Fmi3Value; readArray(name: string): Fmi3Value[]; terminate(): void; }
```

## See Also

[`Fmi3Activation`](Fmi3Activation.md) · [`Fmi3Clock`](Fmi3Clock.md) · [`Fmi3Interval`](Fmi3Interval.md) · [`Fmi3ScheduleDescription`](Fmi3ScheduleDescription.md) · [`Fmi3ScheduledExecution`](Fmi3ScheduledExecution.md) · [`Fmi3ScheduledSession`](Fmi3ScheduledSession.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/schedule.ts#L202`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/fmi/schedule.ts#L202)

<!-- END GENERATED -->
