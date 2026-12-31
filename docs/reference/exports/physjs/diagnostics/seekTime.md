[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / seekTime

# seekTime

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L106)

**Usage**

```ts
seekTime(world, recording, time)
```

Restore the most recent sample at or before a retained time in seconds.

## Import

```ts
import { seekTime } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function seekTime(world: World, recording: WorldRecording, time: number): RecordedFrame
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L106)

<!-- END GENERATED -->
