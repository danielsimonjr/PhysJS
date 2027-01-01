[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamWrench

# spatialBeamWrench

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-wrench.ts:343`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-wrench.ts#L343)

**Usage**

```ts
spatialBeamWrench(s, i, which)
```

Project the target or last accepted load on the current configuration. This query leaves the model unchanged.

## Import

```ts
import { spatialBeamWrench } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialBeamWrench(s: Model, i: number, which?: "target" | "accepted"): SpatialWrenchResult
```

## See Also

[`setSpatialBeamWrench`](setSpatialBeamWrench.md) · [`SpatialBeamWrench`](SpatialBeamWrench-type-2.md) · [`SpatialWrenchResult`](SpatialWrenchResult.md) · [`SpatialWrenchState`](SpatialWrenchState.md) · [`SpatialWrenchStation`](SpatialWrenchStation.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-wrench.ts#L343`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-wrench.ts#L343)

<!-- END GENERATED -->
