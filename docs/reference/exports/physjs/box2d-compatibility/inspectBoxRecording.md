[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / inspectBoxRecording

# inspectBoxRecording

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-recording.ts:386`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-recording.ts#L386)

**Usage**

```ts
inspectBoxRecording(source)
```

Inspect framing without executing commands or interpreting native world memory.

## Import

```ts
import { inspectBoxRecording } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function inspectBoxRecording(source: Source): { dims: 2 | 3; version: "3.13" | "2.2"; snapshotBytes: number; registryBytes: number; frames: number; operations: Map<number, number>; geometryKinds: number[]; queryTags: Map<bigint, BoxQueryTag>; }
```

## See Also

[`BoxContactImpulse`](BoxContactImpulse.md) · [`BoxContinuousImpact`](BoxContinuousImpact.md) · [`BoxReplayOptions`](BoxReplayOptions.md) · [`replayBoxCommands`](replayBoxCommands.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-recording.ts#L386`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-recording.ts#L386)

<!-- END GENERATED -->
