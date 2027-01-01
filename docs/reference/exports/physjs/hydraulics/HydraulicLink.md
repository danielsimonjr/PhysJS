[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicLink

# HydraulicLink

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-links.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-links.ts#L20)

**Usage**

```ts
interface HydraulicLink
```

A bidirectional restriction. Positive flow goes from A to B. Use zero-based drive indices, or hydraulic IDs in a scenario.

## Import

```ts
import type { HydraulicLink } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicLink<Drive extends number | string = number>
```

## Public Members

<a id="member-drivea"></a>
- `readonly driveA: Drive` — *Unverified: no doc comment*
<a id="member-chambera"></a>
- `readonly chamberA: "rod" | "piston"` — *Unverified: no doc comment*
<a id="member-driveb"></a>
- `readonly driveB: Drive` — *Unverified: no doc comment*
<a id="member-chamberb"></a>
- `readonly chamberB: "rod" | "piston"` — *Unverified: no doc comment*
<a id="member-opening"></a>
- `readonly opening?: number` — Fraction of the full orifice area exposed, from 0 to 1. Default 1.
<a id="member-diameter"></a>
- `readonly diameter?: number` — Orifice diameter in m at full opening. Default 0.006.
<a id="member-density"></a>
- `readonly density?: number` — Oil density in kg/m³. Default 850.
<a id="member-discharge"></a>
- `readonly discharge?: number` — Discharge coefficient. Default 0.8.
<a id="member-transition"></a>
- `readonly transition?: number` — Pressure drop separating linear and square-root flow in Pa. Default 200000.

## See Also

[`HydraulicLinkReport`](HydraulicLinkReport.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md) · [`effectiveViscosity`](effectiveViscosity.md) · [`getHydraulicMotion`](getHydraulicMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-links.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-links.ts#L20)

<!-- END GENERATED -->
