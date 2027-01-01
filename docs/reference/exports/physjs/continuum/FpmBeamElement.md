[PhysJS Reference](../../index.md) / [Continuum](index.md) / FpmBeamElement

# FpmBeamElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-fpm.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/beam-fpm.ts#L22)

**Usage**

```ts
interface FpmBeamElement
```

Two-node elastic beam with independent constitutive coupling at each end.

## Import

```ts
import type { FpmBeamElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FpmBeamElement
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-up"></a>
- `readonly up: readonly number[]` — *Unverified: no doc comment*
<a id="member-endsection"></a>
- `readonly endSection?: Partial<FpmBeamSection>` — Linearly interpolate matrix entries. Omitted matrices remain constant.
<a id="member-formulation"></a>
- `readonly formulation?: "chrono-10" | "equilibrated"` — Use equilibrated force interpolation (default) or the locally frozen cubic field and four-point integration of Chrono 10's tapered FPM beam.
<a id="member-rigiditymatrix"></a>
- `readonly rigidityMatrix: Matrix` — Symmetric positive definite 6x6, mapping axial strain, two engineering shears, twist rate and Y,Z curvatures to N,Vy,Vz,T,My,Mz.
<a id="member-massmatrix"></a>
- `readonly massMatrix: Matrix` — Symmetric 6x6 line inertia in [v, omega] order. Includes first moments and rotational inertia about the reference line, not the centroid.

## See Also

[`FpmBeamSection`](FpmBeamSection.md) · [`FpmFrameElement`](FpmFrameElement.md) · [`FpmSpatialElement`](FpmSpatialElement.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-fpm.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/beam-fpm.ts#L22)

<!-- END GENERATED -->
