[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleShaftTelemetry

# VehicleShaftTelemetry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-shafts.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-shafts.ts#L89)

**Usage**

```ts
interface VehicleShaftTelemetry
```

End rates and mean torques during one accepted vehicle step.

## Import

```ts
import type { VehicleShaftTelemetry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleShaftTelemetry
```

## Public Members

<a id="member-engine"></a>
- `readonly engine: { enabled: boolean; command: { throttle: number; ignition: boolean; starter: boolean; }; running: boolean; opening: number; positions: number[]; speeds: number[]; relativeSpeed: number; combustionTorque: number; starterTorque: number; lossTorque: number; impulses: number[]; torques: number[]; }` — *Unverified: no doc comment*
<a id="member-converter"></a>
- `readonly converter: TorqueConverterState` — *Unverified: no doc comment*
<a id="member-gearbox"></a>
- `readonly gearbox: { enabled: boolean; selector: number | "auto"; gear: number; ratio: number; target: number; phase: "engaged" | "engaging" | "neutral" | "releasing" | "selecting" | "synchronizing"; phaseTime: number; capacity: number; nominalCapacity?: number; packs?: { temperature: number; wear: number; capacityFactor: number; availableLimits: [number, number]; generatedHeat: number; rejectedHeat: number; storedEnergy: number; gear: number; availableSynchronizerTorque: number; }[]; shiftCount: number; slipWork: number; slipSpeed: number; positions: number[]; speeds: number[]; impulses: number[]; torques: number[]; }` — *Unverified: no doc comment*
<a id="member-lockup"></a>
- `readonly lockup?: ClutchState` — *Unverified: no doc comment*
<a id="member-roadtorques"></a>
- `readonly roadTorques: readonly number[]` — Signed wheel-side road and rolling moments, in wheel order.
<a id="member-housingtorque"></a>
- `readonly housingTorque: number` — Net torque applied directly to the chassis about local +X from non-wheel rotor acceleration.
<a id="member-longitudinalhousingtorque"></a>
- `readonly longitudinalHousingTorque?: number` — Additional chassis torque about local +Z for a longitudinal driveline, N m.
<a id="member-housing"></a>
- `readonly housing?: ShaftHousingReaction` — Rotor acceleration feedback when a mobile housing is enabled.
<a id="member-flexstate"></a>
- `readonly flexState?: ShaftFlexState` — End twist and differential rate at each flexible section.
<a id="member-flex"></a>
- `readonly flex?: ShaftFlexTelemetry` — Transmitted torque, elastic energy and step losses at each flexible section.
<a id="member-sidegeartorques"></a>
- `readonly sideGearTorques?: readonly number[]` — With flexible half-shafts, combined differential and lock reactions before shaft flex.
<a id="member-inboardbraketorques"></a>
- `readonly inboardBrakeTorques?: readonly number[]` — Signed service-brake torques on inner rotors in wheel order, zero at wheel brakes.
<a id="member-center"></a>
- `readonly center?: PlanetaryState` — *Unverified: no doc comment*
<a id="member-front"></a>
- `readonly front?: PlanetaryState` — *Unverified: no doc comment*
<a id="member-rear"></a>
- `readonly rear?: PlanetaryState` — *Unverified: no doc comment*
<a id="member-frontconical"></a>
- `readonly frontConical?: ConicalGearState` — *Unverified: no doc comment*
<a id="member-rearconical"></a>
- `readonly rearConical?: ConicalGearState` — *Unverified: no doc comment*
<a id="member-frontclutch"></a>
- `readonly frontClutch?: ClutchState` — *Unverified: no doc comment*
<a id="member-rearclutch"></a>
- `readonly rearClutch?: ClutchState` — *Unverified: no doc comment*
<a id="member-centerclutch"></a>
- `readonly centerClutch?: ClutchState` — *Unverified: no doc comment*

## See Also

[`VehicleShaftDrive`](VehicleShaftDrive.md) · [`VehicleShaftDriveOptions`](VehicleShaftDriveOptions.md) · [`VehicleShaftDriveState`](VehicleShaftDriveState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-shafts.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-shafts.ts#L89)

<!-- END GENERATED -->
