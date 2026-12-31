[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / recordStep

# recordStep

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L80)

**Usage**

```ts
recordStep(world, recording, dt, advance)
```

Advance once using a chosen backend and record the result.

## Import

```ts
import { recordStep } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function recordStep(world: World, recording: WorldRecording, dt: number, advance?: (world: World, dt: number) => void): RecordedFrame
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L80)

<!-- END GENERATED -->
