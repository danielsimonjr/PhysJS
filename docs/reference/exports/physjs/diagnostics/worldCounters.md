[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / worldCounters

# worldCounters

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:138`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/diagnostics.ts#L138)

**Usage**

```ts
worldCounters(world)
```

Current storage and previous step counters. Does not run collision detection.

## Import

```ts
import { worldCounters } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function worldCounters(world: World): { time: number; steps: number; bodies: number; bodyCapacity: number; dynamic: number; sleeping: number; colliders: number; enabled: number; sensors: number; joints: number; touchingPairs: number; sensorPairs: number; cachedPoints: number; queuedEvents: number; }
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L138`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/diagnostics.ts#L138)

<!-- END GENERATED -->
