[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamDamping

# spatialBeamDamping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-damping.ts:244`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/beam-damping.ts#L244)

**Usage**

```ts
spatialBeamDamping(s, displacement?, rotation?, velocity?)
```

Inspect material damping at the current or supplied state without changing the beam. Includes section and bushing dashpots.

## Import

```ts
import { spatialBeamDamping } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialBeamDamping(s: SpatialBeam, displacement?: Float64Array, rotation?: Float64Array, velocity?: Float64Array): SpatialBeamDamping<number[][]>
function spatialBeamDamping(s: SparseSpatialBeam, displacement?: Float64Array, rotation?: Float64Array, velocity?: Float64Array): SpatialBeamDamping<CsrMatrix>
function spatialBeamDamping(s: Model, displacement?: Float64Array, rotation?: Float64Array, velocity?: Float64Array): SpatialBeamDamping<number[][] | CsrMatrix>
```

## See Also

[`BeamDampingStation`](BeamDampingStation.md) · [`cosseratDampingResponse`](cosseratDampingResponse.md) · [`CosseratDampingResponse`](CosseratDampingResponse-interface-2.md) · [`SpatialBeamDamping`](SpatialBeamDamping-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-damping.ts#L244`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/beam-damping.ts#L244)

<!-- END GENERATED -->
