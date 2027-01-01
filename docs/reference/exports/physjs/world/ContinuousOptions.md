[PhysJS Reference](../../index.md) / [World](index.md) / ContinuousOptions

# ContinuousOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/continuous.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/continuous.ts#L62)

**Usage**

```ts
interface ContinuousOptions
```

Controls for continuous collision detection.

## Import

```ts
import type { ContinuousOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContinuousOptions
```

## Public Members

<a id="member-simplexcache"></a>
- `readonly simplexCache?: ContactSimplexCache` — Reuse verified separating features during advancement, retry and later steps.
<a id="member-precontinuous"></a>
- `readonly preContinuous?: (impact: ContinuousImpact) => boolean` — False ignores this sweep candidate. Keep pure because refinements can repeat the call.
<a id="member-maxsubsteps"></a>
- `readonly maxSubsteps?: number` — Hard limit on collision splits. The step rolls back if exceeded.
<a id="member-substeps"></a>
- `readonly substeps?: number` — Optional minimum number of regular substeps for angular and accelerated motion.
<a id="member-onlyenabled"></a>
- `readonly onlyEnabled?: boolean` — Only split on pairs involving at least one body with ccdEnabled. Defaults to all pairs.
<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Reference or WASM stepper.
<a id="member-mode"></a>
- `readonly mode?: "adaptive" | "deferred"` — CCD strategy: - `'adaptive'` (default): TOI substepping via conservative advancement. - `'deferred'`: Box2D/Box3D frame-end clipping via `deferredSweeps` after `advance()`.
<a id="member-toirefinement"></a>
- `readonly toiRefinement?: "box" | "exact"` — TOI refinement used with `mode: 'deferred'`: - `'exact'` (default): conservative PhysJS sweep TOI. - `'box'`: Box2D/Box3D tolerance-band refinement (`BOX_LINEAR_SLOP`).
<a id="member-sweepsensors"></a>
- `readonly sweepSensors?: boolean` — Sweep thin sensors against moving bodies so fast pass-through crossings emit events. Defaults to false.
<a id="member-sensorcrossingmode"></a>
- `readonly sensorCrossingMode?: "frame-end" | "immediate"` — Event timing for transient pass-through sensor crossings when `sweepSensors` is true: - `'immediate'` (default): emits `sensorBegin` followed by `sensorEnd` in the same step when exited. - `'frame-end'`: Box2D/Box3D semantics — latches transient crossings as active at frame end so `sensorBegin` fires on frame N and `sensorEnd` fires on frame N+1.
<a id="member-safetyfactors"></a>
- `readonly safetyFactors?: ReadonlyMap<BodyHandle, number>` — Optional per-body safety factor overrides for `mode: 'deferred'` (default 0.5).
<a id="member-filtercontactpair"></a>
- `readonly filterContactPair?: FilterPair<0 | 1 | null>` — For subscribed solids, return null to drop a pair, EMPTY for events only, or COMPUTE_IMPULSE to use the normal solver rules.
<a id="member-filterintersectionpair"></a>
- `readonly filterIntersectionPair?: FilterPair<boolean>` — For subscribed pairs involving sensors, return false to skip overlap detection.

## See Also

[`ContinuousImpact`](ContinuousImpact.md) · [`stepContinuous`](stepContinuous.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/continuous.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/continuous.ts#L62)

<!-- END GENERATED -->
