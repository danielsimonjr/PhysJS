[PhysJS Reference](../../index.md) / [Continuum](index.md) / MooneyRivlinResponse

# MooneyRivlinResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/mooney-rivlin.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/mooney-rivlin.ts#L15)

**Usage**

```ts
interface MooneyRivlinResponse
```

Point quantities for the material metric, including any enhanced strain.

## Import

```ts
import type { MooneyRivlinResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MooneyRivlinResponse
```

## Public Members

<a id="member-materialjacobian"></a>
- `readonly materialJacobian: number` — sqrt(det C) for the material metric. May differ from det F with strain enhancement.
<a id="member-firstisochoric"></a>
- `readonly firstIsochoric: number` — First and second invariants after removal of the volumetric stretch.
<a id="member-secondisochoric"></a>
- `readonly secondIsochoric: number` — *Unverified: no doc comment*
<a id="member-energydensity"></a>
- `readonly energyDensity: number` — Energy per reference volume in J/m³.
<a id="member-secondpiola"></a>
- `readonly secondPiola: readonly Vec[]` — Second Piola–Kirchhoff stress in Pa.

## See Also

[`mooneyRivlin`](mooneyRivlin.md) · [`MooneyRivlinMaterial`](MooneyRivlinMaterial.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/mooney-rivlin.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/mooney-rivlin.ts#L15)

<!-- END GENERATED -->
