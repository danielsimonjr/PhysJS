[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / seekTime

# seekTime

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L106)

**Usage**

```ts
seekTime(world, recording, time)
```

Restore the most recent sample at or before a retained time in seconds.

## Import

```ts
import { seekTime } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function seekTime(world: World, recording: WorldRecording, time: number): RecordedFrame
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L106)

<!-- END GENERATED -->
