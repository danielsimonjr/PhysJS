[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamMass

# SpatialBeamMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-inertia.ts:285`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spline-inertia.ts#L285)

**Usage**

```ts
interface SpatialBeamMass
```

Instantaneous assembled mass and conjugate momenta in world axes. The gravity vector is the generalized load for the requested acceleration.

## Import

```ts
import type { SpatialBeamMass } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamMass<T>
```

## Public Members

<a id="member-matrix"></a>
- `matrix: T` — *Unverified: no doc comment*
<a id="member-momentum"></a>
- `momentum: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `gravity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-kinetic"></a>
- `kinetic: number` — *Unverified: no doc comment*

## See Also

[`DistributedInertia`](DistributedInertia.md) · [`LumpedInertia`](LumpedInertia.md) · [`spatialBeamMass`](spatialBeamMass.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-inertia.ts#L285`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spline-inertia.ts#L285)

<!-- END GENERATED -->
