[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / seekFrame

# seekFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L99)

**Usage**

```ts
seekFrame(world, recording, index)
```

Restore a retained frame by its original index. Only use trusted state.

## Import

```ts
import { seekFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function seekFrame(world: World, recording: WorldRecording, index: number): RecordedFrame
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L99)

<!-- END GENERATED -->
