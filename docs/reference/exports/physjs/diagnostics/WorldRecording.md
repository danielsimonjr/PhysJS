[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / WorldRecording

# WorldRecording

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L38)

**Usage**

```ts
interface WorldRecording
```

Sequence of captured world states.

## Import

```ts
import type { WorldRecording } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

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
- Source [`functions/src/diagnostics.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L38)

<!-- END GENERATED -->
