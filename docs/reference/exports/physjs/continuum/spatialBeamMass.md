[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamMass

# spatialBeamMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-inertia.ts:293`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spline-inertia.ts#L293)

**Usage**

```ts
spatialBeamMass(s, gravity?)
```

Assemble the current inertia operator in world axes. The optional gravity argument is a diagnostic acceleration and defaults to zero.

## Import

```ts
import { spatialBeamMass } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialBeamMass(s: SpatialBeam, gravity?: readonly number[]): SpatialBeamMass<number[][]>
function spatialBeamMass(s: SparseSpatialBeam, gravity?: readonly number[]): SpatialBeamMass<CsrMatrix>
function spatialBeamMass(s: Model, gravity?: readonly number[]): SpatialBeamMass<number[][] | CsrMatrix>
```

## See Also

[`DistributedInertia`](DistributedInertia.md) · [`LumpedInertia`](LumpedInertia.md) · [`SpatialBeamMass`](SpatialBeamMass-interface-2.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-inertia.ts#L293`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spline-inertia.ts#L293)

<!-- END GENERATED -->
