[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ShaftDrivelineResult

# ShaftDrivelineResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:403`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-driveline.ts#L403)

**Usage**

```ts
interface ShaftDrivelineResult
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftDrivelineResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftDrivelineResult
```

## Public Members

<a id="member-shaftspeed"></a>
- `readonly shaftSpeed: number` — *Unverified: no doc comment*
<a id="member-wheelspeeds"></a>
- `readonly wheelSpeeds: readonly number[]` — *Unverified: no doc comment*
<a id="member-drivetorques"></a>
- `readonly driveTorques: readonly number[]` — Torque reaching each wheel, after any flexible half-shaft.
<a id="member-braketorques"></a>
- `readonly brakeTorques?: readonly number[]` — Signed reactions directly on each wheel if brakeLimits were supplied.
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

[`ConicalGearState`](ConicalGearState.md) · [`DifferentialLocks`](DifferentialLocks.md) · [`DrivenAxleOptions`](DrivenAxleOptions.md) · [`ShaftDrivelineInput`](ShaftDrivelineInput.md) · [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) · [`ShaftDrivelineStand`](ShaftDrivelineStand.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L403`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-driveline.ts#L403)

<!-- END GENERATED -->
