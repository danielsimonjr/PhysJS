[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellSelfContact

# ShellSelfContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-contact.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/shell-contact.ts#L20)

**Usage**

```ts
interface ShellSelfContact
```

Automatic two-sided contact across nonincident panels of a shell model.

## Import

```ts
import type { ShellSelfContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSelfContact
```

## Public Members

<a id="member-law"></a>
- `readonly law?: "hertz" | "hooke"` — Hooke is linear in depth. Hertz multiplies the rate and stiffness coefficients by the square root of depth in metres.
<a id="member-normalstiffness"></a>
- `readonly normalStiffness: number` — Normal coefficient in Pa/m for Hooke or Pa/m^(3/2) for Hertz.
<a id="member-normaldamping"></a>
- `readonly normalDamping?: number` — Normal dashpot in Pa s/m for Hooke or Pa s/m^(3/2) for Hertz.
<a id="member-friction"></a>
- `readonly friction?: number` — Nonnegative Coulomb coefficient, default zero.
<a id="member-shearstiffness"></a>
- `readonly shearStiffness?: number` — Tangential spring in Pa/m. Hertz scaling applies only to one-step memory.
<a id="member-sheardamping"></a>
- `readonly shearDamping?: number` — Tangential dashpot for one-step memory, in the same units as normalDamping.
<a id="member-memory"></a>
- `readonly memory?: "elastic" | "one-step"` — Transport elastic slip between increments (default for a spring) or use only the current displacement and rate (default with shear damping).
<a id="member-subdivisions"></a>
- `readonly subdivisions?: number` — Contact integration cells per natural axis, integer 1–32. Default 1.
<a id="member-maxpenetrationfraction"></a>
- `readonly maxPenetrationFraction?: number` — Limit on overlap as a fraction of the two half thicknesses, in (0,1). Default 0.9.
<a id="member-exclude"></a>
- `readonly exclude?: readonly (readonly number[])[]` — Additional unordered panel pairs to ignore, using zero-based element indices.

## See Also

[`ShellContactPoint`](ShellContactPoint.md) · [`ShellContactResponse`](ShellContactResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-contact.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/shell-contact.ts#L20)

<!-- END GENERATED -->
