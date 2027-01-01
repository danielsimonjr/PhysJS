[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / WorldCounters

# WorldCounters

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:138`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L138)

**Usage**

```ts
interface WorldCounters
```

Read-only storage, topology and previous-step counters returned by `worldCounters`.

## Import

```ts
import type { WorldCounters } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WorldCounters
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-steps"></a>
- `readonly steps: number` — *Unverified: no doc comment*
<a id="member-bodies"></a>
- `readonly bodies: number` — *Unverified: no doc comment*
<a id="member-bodycapacity"></a>
- `readonly bodyCapacity: number` — *Unverified: no doc comment*
<a id="member-static"></a>
- `readonly static: number` — *Unverified: no doc comment*
<a id="member-kinematic"></a>
- `readonly kinematic: number` — *Unverified: no doc comment*
<a id="member-dynamic"></a>
- `readonly dynamic: number` — *Unverified: no doc comment*
<a id="member-awake"></a>
- `readonly awake: number` — *Unverified: no doc comment*
<a id="member-sleeping"></a>
- `readonly sleeping: number` — *Unverified: no doc comment*
<a id="member-disabled"></a>
- `readonly disabled: number` — *Unverified: no doc comment*
<a id="member-islands"></a>
- `readonly islands: number` — *Unverified: no doc comment*
<a id="member-colliders"></a>
- `readonly colliders: number` — *Unverified: no doc comment*
<a id="member-enabled"></a>
- `readonly enabled: number` — *Unverified: no doc comment*
<a id="member-sensors"></a>
- `readonly sensors: number` — *Unverified: no doc comment*
<a id="member-chains"></a>
- `readonly chains: number` — *Unverified: no doc comment*
<a id="member-heightfields"></a>
- `readonly heightfields: number` — *Unverified: no doc comment*
<a id="member-voxelgrids"></a>
- `readonly voxelGrids: number` — *Unverified: no doc comment*
<a id="member-joints"></a>
- `readonly joints: number` — *Unverified: no doc comment*
<a id="member-touchingpairs"></a>
- `readonly touchingPairs: number` — *Unverified: no doc comment*
<a id="member-sensorpairs"></a>
- `readonly sensorPairs: number` — *Unverified: no doc comment*
<a id="member-cachedpoints"></a>
- `readonly cachedPoints: number` — *Unverified: no doc comment*
<a id="member-queuedevents"></a>
- `readonly queuedEvents: number` — *Unverified: no doc comment*
<a id="member-broadphasetreeheight"></a>
- `readonly broadphaseTreeHeight: number` — *Unverified: no doc comment*
<a id="member-querytreeheight"></a>
- `readonly queryTreeHeight: number` — *Unverified: no doc comment*

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L138`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L138)

<!-- END GENERATED -->
