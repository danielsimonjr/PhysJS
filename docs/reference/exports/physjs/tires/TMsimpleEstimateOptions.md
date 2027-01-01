[PhysJS Reference](../../index.md) / [Tires](index.md) / TMsimpleEstimateOptions

# TMsimpleEstimateOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tmsimple.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tmsimple.ts#L5)

**Usage**

```ts
interface TMsimpleEstimateOptions
```

Estimate a TMsimple tire from its rated load and section dimensions.

## Import

```ts
import type { TMsimpleEstimateOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TMsimpleEstimateOptions
```

## Public Members

<a id="member-category"></a>
- `readonly category: "passenger" | "truck"` — Passenger 70-series or truck 80-series reference curve family.
<a id="member-ratedload"></a>
- `readonly ratedLoad: number` — Force in N at rated inflation pressure.
<a id="member-mass"></a>
- `readonly mass: number` — Tire mass in kg, used for the vertical damping estimate.
<a id="member-width"></a>
- `readonly width: number` — Section width in m.
<a id="member-aspectratio"></a>
- `readonly aspectRatio: number` — Section height divided by width, e.g. 0.7 for a 70-series tire.
<a id="member-rimdiameter"></a>
- `readonly rimDiameter: number` — Rim diameter in m.
<a id="member-pressureratio"></a>
- `readonly pressureRatio?: number` — Actual pressure divided by rated pressure. Defaults to 1.
<a id="member-dampingratio"></a>
- `readonly dampingRatio?: number` — Fraction of critical damping. Defaults to 0.5.

## See Also

[`estimateTMsimpleTire`](estimateTMsimpleTire.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmsimple.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tmsimple.ts#L5)

<!-- END GENERATED -->
