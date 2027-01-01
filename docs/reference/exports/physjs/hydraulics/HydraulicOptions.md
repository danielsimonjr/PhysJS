[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicOptions

# HydraulicOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:78`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L78)

**Usage**

```ts
interface HydraulicOptions
```

Fluid, chamber and valve parameters for a hydraulic actuator.

## Import

```ts
import type { HydraulicOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicOptions
```

## Public Members

<a id="member-supply"></a>
- `readonly supply: number` — Pump and return pressures in Pa, in the same gauge as the state.
<a id="member-tank"></a>
- `readonly tank: number` — *Unverified: no doc comment*
<a id="member-bore"></a>
- `readonly bore?: number` — Cylinder bore and rod diameters, m.
<a id="member-rod"></a>
- `readonly rod?: number` — *Unverified: no doc comment*
<a id="member-lengths"></a>
- `readonly lengths?: NumericInput` — Initial oil lengths in metres and flexible line volumes in m³, piston first.
<a id="member-hoses"></a>
- `readonly hoses?: NumericInput` — *Unverified: no doc comment*
<a id="member-bulk"></a>
- `readonly bulk?: NumericInput` — Bulk moduli of oil, hose walls and cylinder walls respectively, Pa.
<a id="member-damping"></a>
- `readonly damping?: number` — Viscous piston resistance in N s/m.
<a id="member-cushion"></a>
- `readonly cushion?: NumericInput` — End cushion clearance (m), spring (N/m) and damping (N s/m).
<a id="member-frequency"></a>
- `readonly frequency?: number` — Valve bandwidth in Hz, dimensionless spool dead zone, and linear transition pressure in Pa.
<a id="member-spoolintegration"></a>
- `readonly spoolIntegration?: "exact" | "implicit"` — Use backward Euler with both pressure equations (default), or exact spool relaxation.
<a id="member-deadzone"></a>
- `readonly deadZone?: number` — *Unverified: no doc comment*
<a id="member-transition"></a>
- `readonly transition?: number` — *Unverified: no doc comment*
<a id="member-ratedflow"></a>
- `readonly ratedFlow?: number` — Volume flow in m³/s at full opening and the rated pressure difference in Pa.
<a id="member-ratedpressure"></a>
- `readonly ratedPressure?: number` — *Unverified: no doc comment*
<a id="member-relief"></a>
- `readonly relief?: { readonly piston?: HydraulicReliefValve; readonly rod?: HydraulicReliefValve; }` — Optional independent relief valves on the two cylinder chambers.
<a id="member-throttle"></a>
- `readonly throttle?: { readonly volume: number; readonly diameter?: number; readonly density?: number; readonly discharge?: number; readonly transition?: number; }` — Optional third pressure on the piston delivery line.
<a id="member-cavitation"></a>
- `readonly cavitation?: HydraulicCavitationOptions` — Optional cavitation and entrained-air bulk-modulus model.

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicReliefValve`](HydraulicReliefValve.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L78`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L78)

<!-- END GENERATED -->
