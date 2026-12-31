[PhysJS Reference](../../index.md) / [Continuum](index.md) / BeamShear

# BeamShear

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/timoshenko.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/timoshenko.ts#L8)

**Usage**

```ts
interface BeamShear
```

Both directions use the local Y,Z translation order.

## Import

```ts
import type { BeamShear } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BeamShear
```

## Public Members

<a id="member-rigidity"></a>
- `readonly rigidity: readonly number[]` — Effective shear stiffnesses including the shear correction, N.
<a id="member-bendingfraction"></a>
- `readonly bendingFraction: readonly number[]` — Fraction of chord mismatch accommodated by bending, 1/(1 + phi).
<a id="member-shearfraction"></a>
- `readonly shearFraction: readonly number[]` — Complement evaluated independently to preserve very small strains.

## See Also

[`BeamSectionResult`](BeamSectionResult.md) · [`TimoshenkoMassInterpolation`](TimoshenkoMassInterpolation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/timoshenko.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/timoshenko.ts#L8)

<!-- END GENERATED -->
