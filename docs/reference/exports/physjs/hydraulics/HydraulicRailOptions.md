[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicRailOptions

# HydraulicRailOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-rail.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-rail.ts#L45)

**Usage**

```ts
interface HydraulicRailOptions
```

The inlet spool selects source, hold or return. Cylinder options specify the common source and return pressures.

## Import

```ts
import type { HydraulicRailOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicRailOptions
```

## Public Members

<a id="member-supply"></a>
- `readonly supply?: number` — Reservoir pressures in Pa. Required for a machine-only circuit. Otherwise inferred from the cylinders and checked for agreement.
<a id="member-tank"></a>
- `readonly tank?: number` — *Unverified: no doc comment*
<a id="member-spoolintegration"></a>
- `readonly spoolIntegration?: "average" | "exact" | "implicit"` — Implicit (default) or exact endpoint lag. 'average' integrates the valve area over the interval using exact first-order spool motion.
<a id="member-volume"></a>
- `readonly volume: number` — Oil volume in m³ at the reference state.
<a id="member-bulk"></a>
- `readonly bulk?: number` — Effective bulk modulus in Pa, including wall compliance. Default 1.5e9.
<a id="member-hose"></a>
- `readonly hose?: HydraulicHoseOptions` — Distributed hose between the inlet spool and cylinder rail.
<a id="member-relief"></a>
- `readonly relief?: HydraulicReliefValve` — Optional one-way pressure relief from rail to tank.
<a id="member-cavitation"></a>
- `readonly cavitation?: HydraulicCavitationOptions` — Optional cavitation and entrained-air bulk-modulus model.
<a id="member-thermal"></a>
- `readonly thermal?: HydraulicThermalOptions` — Optional lumped fluid thermal balance and viscosity-temperature feedback.
<a id="member-frequency"></a>
- `readonly frequency?: number` — Valve bandwidth in Hz, dimensionless spool dead zone, and linear transition pressure in Pa.
<a id="member-deadzone"></a>
- `readonly deadZone?: number` — *Unverified: no doc comment*
<a id="member-transition"></a>
- `readonly transition?: number` — *Unverified: no doc comment*
<a id="member-ratedflow"></a>
- `readonly ratedFlow?: number` — Volume flow in m³/s at full opening and the rated pressure difference in Pa.
<a id="member-ratedpressure"></a>
- `readonly ratedPressure?: number` — *Unverified: no doc comment*

## See Also

[`HydraulicRail`](HydraulicRail.md) · [`HydraulicRailDrive`](HydraulicRailDrive.md) · [`HydraulicRailReport`](HydraulicRailReport.md) · [`HydraulicRailState`](HydraulicRailState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-rail.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-rail.ts#L45)

<!-- END GENERATED -->
