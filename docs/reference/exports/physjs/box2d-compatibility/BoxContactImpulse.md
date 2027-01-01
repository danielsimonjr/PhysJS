[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxContactImpulse

# BoxContactImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-recording.ts:153`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-recording.ts#L153)

**Usage**

```ts
interface BoxContactImpulse
```

One solved contact point in an ordered recording frame. All impulses are in N s.

## Import

```ts
import type { BoxContactImpulse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxContactImpulse
```

## Public Members

<a id="member-collidera"></a>
- `readonly colliderA: ColliderHandle` — *Unverified: no doc comment*
<a id="member-colliderb"></a>
- `readonly colliderB: ColliderHandle` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: readonly number[]` — Detection position and normal from A to B, in world coordinates.
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — *Unverified: no doc comment*
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — Relaxed impulse on the final pass, including restitution.
<a id="member-transferrednormalimpulse"></a>
- `readonly transferredNormalImpulse: number` — Sum of impulses transferred to B along the normal, across all passes.
<a id="member-totalnormalimpulse"></a>
- `readonly totalNormalImpulse: number` — Native manifold readback. Box3D includes each compression accumulator again.

## See Also

[`BoxContinuousImpact`](BoxContinuousImpact.md) · [`BoxReplayOptions`](BoxReplayOptions.md) · [`inspectBoxRecording`](inspectBoxRecording.md) · [`replayBoxCommands`](replayBoxCommands.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-recording.ts#L153`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-recording.ts#L153)

<!-- END GENERATED -->
