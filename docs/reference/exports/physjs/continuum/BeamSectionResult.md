[PhysJS Reference](../../index.md) / [Continuum](index.md) / BeamSectionResult

# BeamSectionResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/timoshenko.ts:165`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/timoshenko.ts#L165)

**Usage**

```ts
interface BeamSectionResult
```

Interpolated section at a normalized reference coordinate. All vectors except the world position are in the member axes.

## Import

```ts
import type { BeamSectionResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BeamSectionResult
```

## Public Members

<a id="member-position"></a>
- `readonly position: number[]` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: number[]` — Motion relative to the member frame, m and rad respectively.
<a id="member-rotation"></a>
- `readonly rotation: number[]` — *Unverified: no doc comment*
<a id="member-strain"></a>
- `readonly strain: number[]` — Axial strain and engineering shear strains along Y and Z.
<a id="member-curvature"></a>
- `readonly curvature: number[]` — Twist rate followed by bending curvatures, 1/m.
<a id="member-force"></a>
- `readonly force: number[]` — Axial and shear resultants on the positive X face, N.
<a id="member-moment"></a>
- `readonly moment: number[]` — Torsion and bending resultants on the positive X face, N m.
<a id="member-elasticdensity"></a>
- `readonly elasticDensity: number` — Strain energy per unit unstretched length, J/m.
<a id="member-sheardensity"></a>
- `readonly shearDensity: number` — *Unverified: no doc comment*

## See Also

[`BeamShear`](BeamShear.md) · [`TimoshenkoMassInterpolation`](TimoshenkoMassInterpolation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/timoshenko.ts#L165`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/timoshenko.ts#L165)

<!-- END GENERATED -->
