[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamWrench

# spatialBeamWrench

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-wrench.ts:343`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-wrench.ts#L343)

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
- Source [`functions/src/continuum/beam-wrench.ts#L343`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-wrench.ts#L343)

<!-- END GENERATED -->
