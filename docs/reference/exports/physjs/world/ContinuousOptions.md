[PhysJS Reference](../../index.md) / [World](index.md) / ContinuousOptions

# ContinuousOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/continuous.ts:53`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/continuous.ts#L53)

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
<a id="member-filtercontactpair"></a>
- `readonly filterContactPair?: FilterPair<0 | 1>` — For subscribed solids, return null to drop a pair, EMPTY for events only, or COMPUTE_IMPULSE to use the normal solver rules.
<a id="member-filterintersectionpair"></a>
- `readonly filterIntersectionPair?: FilterPair<boolean>` — For subscribed pairs involving sensors, return false to skip overlap detection.

## See Also

[`ContinuousImpact`](ContinuousImpact.md) · [`stepContinuous`](stepContinuous.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/continuous.ts#L53`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/continuous.ts#L53)

<!-- END GENERATED -->
