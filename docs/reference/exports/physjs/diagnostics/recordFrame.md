[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / recordFrame

# recordFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:69`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/diagnostics.ts#L69)

**Usage**

```ts
recordFrame(world, recording)
```

Append an exact snapshot including handles, solver caches, events and queued loads.

## Import

```ts
import { recordFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function recordFrame(world: World, recording: WorldRecording): RecordedFrame
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L69`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/diagnostics.ts#L69)

<!-- END GENERATED -->
