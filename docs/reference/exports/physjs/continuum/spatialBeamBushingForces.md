[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamBushingForces

# spatialBeamBushingForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-bushing.ts:332`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/beam-bushing.ts#L332)

**Usage**

```ts
spatialBeamBushingForces(s, u?, q?, v?)
```

Read total elastic and viscous bushing loads at a state without advancing it.

## Import

```ts
import { spatialBeamBushingForces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialBeamBushingForces(s: Model, u?: Float64Array<ArrayBufferLike>, q?: Float64Array<ArrayBufferLike>, v?: Float64Array<ArrayBufferLike>): SpatialBeamBushingResult[]
```

## See Also

[`BeamBushingData`](BeamBushingData.md) · [`SpatialBeamBushing`](SpatialBeamBushing.md) · [`SpatialBeamBushingResult`](SpatialBeamBushingResult.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-bushing.ts#L332`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/beam-bushing.ts#L332)

<!-- END GENERATED -->
