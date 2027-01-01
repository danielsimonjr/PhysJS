[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleStrut

# VehicleStrut

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:148`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-suspension.ts#L148)

**Usage**

```ts
interface VehicleStrut
```

Live rigid-body and joint handles, owned by the world.

## Import

```ts
import type { VehicleStrut } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleStrut
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-joint"></a>
- `readonly joint: JointHandle` — *Unverified: no doc comment*
<a id="member-wishbone"></a>
- `readonly wishbone?: VehicleWishbone` — *Unverified: no doc comment*
<a id="member-frontstrut"></a>
- `readonly frontStrut?: VehicleMacPherson` — *Unverified: no doc comment*
<a id="member-trailingarm"></a>
- `readonly trailingArm?: VehicleTrailingArm` — *Unverified: no doc comment*
<a id="member-leafaxle"></a>
- `readonly leafAxle?: VehicleLeafAxle` — *Unverified: no doc comment*
<a id="member-threelinkaxle"></a>
- `readonly threeLinkAxle?: VehicleThreeLinkAxle` — *Unverified: no doc comment*
<a id="member-shock"></a>
- `readonly shock?: JointHandle` — Optional axial spring-damper joint, separate from the travel guide.
<a id="member-antiroll"></a>
- `readonly antiRoll?: VehicleAntiRollArm` — *Unverified: no doc comment*
<a id="member-tierod"></a>
- `readonly tieRod?: VehicleTieRod` — Front upright connection to a physical steering rack.

## See Also

[`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`detachVehicleSuspension`](detachVehicleSuspension.md) · [`getVehicleAntiRollState`](getVehicleAntiRollState.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`setVehicleEnabled`](setVehicleEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L148`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-suspension.ts#L148)

<!-- END GENERATED -->
