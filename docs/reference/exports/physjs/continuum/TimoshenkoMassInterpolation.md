[PhysJS Reference](../../index.md) / [Continuum](index.md) / TimoshenkoMassInterpolation

# TimoshenkoMassInterpolation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/timoshenko.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/timoshenko.ts#L94)

**Usage**

```ts
interface TimoshenkoMassInterpolation
```

Consistent mass interpolation in the measured, aligned Chrono convention. The elastic section fields and their shear parameters remain unchanged.

## Import

```ts
import type { TimoshenkoMassInterpolation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TimoshenkoMassInterpolation
```

## Public Members

<a id="member-convention"></a>
- `readonly convention: "chrono-10"` — *Unverified: no doc comment*
<a id="member-massangle"></a>
- `readonly massAngle: number` — Native principal mass angle about the member axis, radians.
<a id="member-parameters"></a>
- `readonly parameters: readonly number[]` — Kinetic shear parameters in member Y,Z translation order.
<a id="member-bendingfraction"></a>
- `readonly bendingFraction: readonly number[]` — 1/(1+phi) for each kinetic bending field.

## See Also

[`BeamSectionResult`](BeamSectionResult.md) · [`BeamShear`](BeamShear.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/timoshenko.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/timoshenko.ts#L94)

<!-- END GENERATED -->
