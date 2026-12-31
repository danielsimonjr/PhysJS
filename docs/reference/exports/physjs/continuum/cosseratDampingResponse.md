[PhysJS Reference](../../index.md) / [Continuum](index.md) / cosseratDampingResponse

# cosseratDampingResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-damping.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/beam-damping.ts#L91)

**Usage**

```ts
cosseratDampingResponse(rigidity, damping, rate)
```

Evaluate linear and stiffness-proportional material damping at a single section with diagonal or coupled elastic rigidities.

## Import

```ts
import { cosseratDampingResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function cosseratDampingResponse(rigidity: readonly number[] | CosseratMatrix, damping: CosseratDamping, rate: readonly number[]): CosseratDampingResponse
```

## See Also

[`BeamDampingStation`](BeamDampingStation.md) · [`CosseratDampingResponse`](CosseratDampingResponse-interface-2.md) · [`spatialBeamDamping`](spatialBeamDamping.md) · [`SpatialBeamDamping`](SpatialBeamDamping-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-damping.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/beam-damping.ts#L91)

<!-- END GENERATED -->
