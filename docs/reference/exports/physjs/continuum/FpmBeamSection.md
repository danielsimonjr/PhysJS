[PhysJS Reference](../../index.md) / [Continuum](index.md) / FpmBeamSection

# FpmBeamSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-fpm.ts:12`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-fpm.ts#L12)

**Usage**

```ts
interface FpmBeamSection
```

Fully populated matrix (FPM) section data at a beam endpoint.

## Import

```ts
import type { FpmBeamSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FpmBeamSection
```

## Public Members

<a id="member-rigiditymatrix"></a>
- `readonly rigidityMatrix: Matrix` — Symmetric positive definite 6x6, mapping axial strain, two engineering shears, twist rate and Y,Z curvatures to N,Vy,Vz,T,My,Mz.
<a id="member-massmatrix"></a>
- `readonly massMatrix: Matrix` — Symmetric 6x6 line inertia in [v, omega] order. Includes first moments and rotational inertia about the reference line, not the centroid.

## See Also

[`FpmBeamElement`](FpmBeamElement.md) · [`FpmFrameElement`](FpmFrameElement.md) · [`FpmSpatialElement`](FpmSpatialElement.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-fpm.ts#L12`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-fpm.ts#L12)

<!-- END GENERATED -->
