[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicHoseOptions

# HydraulicHoseOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-hose.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-hose.ts#L13)

**Usage**

```ts
interface HydraulicHoseOptions
```

Uniform line. Effective bulk modulus includes the wall compliance.

## Import

```ts
import type { HydraulicHoseOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicHoseOptions
```

## Public Members

<a id="member-length"></a>
- `readonly length: number` — Length and internal diameter, m.
<a id="member-diameter"></a>
- `readonly diameter: number` — *Unverified: no doc comment*
<a id="member-sections"></a>
- `readonly sections: number` — Number of sections of fluid with independent axial momentum.
<a id="member-density"></a>
- `readonly density?: number` — Density in kg/m³. Default 850.
<a id="member-viscosity"></a>
- `readonly viscosity?: number` — Dynamic viscosity in Pa s for laminar/turbulent losses. Default 0.
<a id="member-bulk"></a>
- `readonly bulk?: number` — Effective hose bulk modulus in Pa. Default 1.5e9.
<a id="member-inletvolume"></a>
- `readonly inletVolume?: number` — Extra volume at the metering inlet, m³, at hose bulk modulus. Default 0.
<a id="member-turbulent"></a>
- `readonly turbulent?: boolean` — Enable laminar-to-turbulent Darcy-Weisbach friction (Haaland formula). Default false.
<a id="member-roughness"></a>
- `readonly roughness?: number` — Internal pipe wall roughness in m for turbulent friction. Default 0 (smooth).
<a id="member-cavitation"></a>
- `readonly cavitation?: HydraulicCavitationOptions` — Optional cavitation and entrained-air bulk-modulus model. Default: that of the rail.

## See Also

[`hydraulicHoseProperties`](hydraulicHoseProperties.md) · [`HydraulicHoseReport`](HydraulicHoseReport.md) · [`HydraulicHoseState`](HydraulicHoseState.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-hose.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-hose.ts#L13)

<!-- END GENERATED -->
