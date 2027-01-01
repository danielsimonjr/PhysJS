[PhysJS Reference](../../index.md) / [chrono](index.md) / ChronoVehicleImportOptions

# ChronoVehicleImportOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/chrono-vehicle.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/chrono-vehicle.ts#L62)

**Usage**

```ts
interface ChronoVehicleImportOptions
```

Optional import overrides and servo defaults for importChronoVehicleJson.

## Import

```ts
import type { ChronoVehicleImportOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ChronoVehicleImportOptions
```

## Public Members

<a id="member-physicalsuspension"></a>
- `readonly physicalSuspension?: boolean` — Emit physical `VehicleOptions.suspension` when suspension and tread tire data are present. Default true.
<a id="member-tirecontact"></a>
- `readonly tireContact?: "envelope" | "fourPoint" | "ray" | "singlePoint" | undefined` — Tire contact method on returned `VehicleOptions`. Default `'ray'`.
<a id="member-tireintegration"></a>
- `readonly tireIntegration?: "explicit" | "implicit" | undefined` — Override wheel integration (`'explicit'` auto-selected for `chronoFiala`, `pac02`, or `shaftDrive`).
<a id="member-defaultfriction"></a>
- `readonly defaultFriction?: number` — Fallback friction when not provided by tire template. Default 0.9.
<a id="member-defaultcornering"></a>
- `readonly defaultCornering?: number` — Fallback cornering stiffness (N/rad) when not provided by tire template. Default 60000.
<a id="member-steeringservo"></a>
- `readonly steeringServo?: { readonly stiffness?: number; readonly damping?: number; readonly maxForce?: number; }` — Position-servo defaults for physical `RackPinion`/`PitmanArm` steering actuators.
<a id="member-pac02"></a>
- `readonly pac02?: Pac02TirOptions` — Forwarded to `loadPac02Tir` when a `Pac02Tire` JSON references a `.tir` file.

## See Also

[`ChronoAxlePair`](ChronoAxlePair.md) · [`ChronoJsonSource`](ChronoJsonSource.md) · [`ChronoVehicleJsonInput`](ChronoVehicleJsonInput.md) · [`importChronoVehicleJson`](importChronoVehicleJson.md) · [`ImportedChronoChassis`](ImportedChronoChassis.md) · [`ImportedChronoVehicle`](ImportedChronoVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [chrono category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-vehicle.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/chrono-vehicle.ts#L62)

<!-- END GENERATED -->
