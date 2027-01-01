[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / replay

# replay

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:121`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/diagnostics.ts#L121)

**Usage**

```ts
replay(world, recording, visit, from, to)
```

Visit restored states in either direction, inclusive. Leaves world at the last visited frame.

## Import

```ts
import { replay } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function replay(world: World, recording: WorldRecording, visit: (world: World, frame: RecordedFrame) => void, from?: number, to?: number): void
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L121`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/diagnostics.ts#L121)

<!-- END GENERATED -->
