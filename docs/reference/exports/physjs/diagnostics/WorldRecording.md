[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / WorldRecording

# WorldRecording

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/diagnostics.ts#L38)

**Usage**

```ts
interface WorldRecording
```

Sequence of captured world states.

## Import

```ts
import type { WorldRecording } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WorldRecording
```

## Public Members

<a id="member-dims"></a>
- `readonly dims: 2 | 3` — *Unverified: no doc comment*
<a id="member-integrator"></a>
- `readonly integrator: "semi-implicit-euler" | "angular-momentum" | "gyroscopic-euler"` — *Unverified: no doc comment*
<a id="member-capacity"></a>
- `readonly capacity: number` — *Unverified: no doc comment*
<a id="member-frames"></a>
- `readonly frames: RecordedFrame[]` — Oldest to newest, retaining original indices after eviction. Treat the buffers as read-only.

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/diagnostics.ts#L38)

<!-- END GENERATED -->
