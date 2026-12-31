[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ConicalGearState

# ConicalGearState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-driveline.ts#L67)

**Usage**

```ts
interface ConicalGearState
```

End rates (rad/s) and mean reactions (N m) of a right-angle gear pair.

## Import

```ts
import type { ConicalGearState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ConicalGearState
```

## Public Members

<a id="member-shaftspeed"></a>
- `readonly shaftSpeed: number` — *Unverified: no doc comment*
<a id="member-carrierspeed"></a>
- `readonly carrierSpeed: number` — *Unverified: no doc comment*
<a id="member-shafttorque"></a>
- `readonly shaftTorque: number` — *Unverified: no doc comment*
<a id="member-carriertorque"></a>
- `readonly carrierTorque: number` — *Unverified: no doc comment*
<a id="member-housingmoment"></a>
- `readonly housingMoment: readonly [number, number, number]` — Bearing reaction on the housing, in chassis axes, already included in vehicle loads.

## See Also

[`DifferentialLocks`](DifferentialLocks.md) · [`DrivenAxleOptions`](DrivenAxleOptions.md) · [`ShaftDrivelineInput`](ShaftDrivelineInput.md) · [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) · [`ShaftDrivelineResult`](ShaftDrivelineResult.md) · [`ShaftDrivelineStand`](ShaftDrivelineStand.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-driveline.ts#L67)

<!-- END GENERATED -->
