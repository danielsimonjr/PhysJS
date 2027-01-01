[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamBushingResult

# SpatialBeamBushingResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-bushing.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/beam-bushing.ts#L54)

**Usage**

```ts
interface SpatialBeamBushingResult
```

Positive loads are applied to the nodes. World moments are about each node.

## Import

```ts
import type { SpatialBeamBushingResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamBushingResult
```

## Public Members

<a id="member-pointa"></a>
- `readonly pointA: number[]` — *Unverified: no doc comment*
<a id="member-pointb"></a>
- `readonly pointB: number[]` — *Unverified: no doc comment*
<a id="member-deformation"></a>
- `readonly deformation: number[]` — A minus B, with the principal relative rotation, in B attachment axes.
<a id="member-rate"></a>
- `readonly rate: number[]` — Local rate of separation and relative spin.
<a id="member-localforce"></a>
- `readonly localForce: number[]` — Restoring force and couple on the B side, in moving attachment axes. World moments below also include the force arms.
<a id="member-localtorque"></a>
- `readonly localTorque: number[]` — *Unverified: no doc comment*
<a id="member-forceona"></a>
- `readonly forceOnA: number[]` — *Unverified: no doc comment*
<a id="member-forceonb"></a>
- `readonly forceOnB: number[]` — *Unverified: no doc comment*
<a id="member-momentona"></a>
- `readonly momentOnA: number[]` — *Unverified: no doc comment*
<a id="member-momentonb"></a>
- `readonly momentOnB: number[]` — *Unverified: no doc comment*
<a id="member-energy"></a>
- `readonly energy: number` — Stored energy relative to the reference, including preload potential. A diagnostic only in the nonconservative Chrono convention.
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — Actual mechanical power lost to the dashpots (W). May have either sign with the native force arms.

## See Also

[`BeamBushingData`](BeamBushingData.md) · [`SpatialBeamBushing`](SpatialBeamBushing.md) · [`spatialBeamBushingForces`](spatialBeamBushingForces.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-bushing.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/beam-bushing.ts#L54)

<!-- END GENERATED -->
