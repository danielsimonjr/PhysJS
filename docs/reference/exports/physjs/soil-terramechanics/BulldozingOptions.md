[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / BulldozingOptions

# BulldozingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil-flow.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil-flow.ts#L5)

**Usage**

```ts
interface BulldozingOptions
```

Settings for the flow of displaced soil.

## Import

```ts
import type { BulldozingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BulldozingOptions
```

## Public Members

<a id="member-flowfactor"></a>
- `readonly flowFactor: number` — Deposited volume per unit of plastic compaction. May exceed one for loose spoil.
<a id="member-erosionangle"></a>
- `readonly erosionAngle: number` — Angle of repose in radians.
<a id="member-iterations"></a>
- `readonly iterations?: number` — Number of conservative slope relaxation sweeps, default 3.
<a id="member-rings"></a>
- `readonly rings?: number` — Number of additional rings beyond the perimeter, default 10.

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil-flow.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil-flow.ts#L5)

<!-- END GENERATED -->
