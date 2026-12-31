[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / recordStep

# recordStep

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/diagnostics.ts#L80)

**Usage**

```ts
recordStep(world, recording, dt, advance)
```

Advance once using a chosen backend and record the result.

## Import

```ts
import { recordStep } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function recordStep(world: World, recording: WorldRecording, dt: number, advance?: (world: World, dt: number) => void): RecordedFrame
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/diagnostics.ts#L80)

<!-- END GENERATED -->
