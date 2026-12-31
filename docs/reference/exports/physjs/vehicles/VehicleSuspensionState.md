[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSuspensionState

# VehicleSuspensionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-suspension.ts#L164)

**Usage**

```ts
interface VehicleSuspensionState
```

Geometry now and reaction on the carrier from the last rigid solve.

## Import

```ts
import type { VehicleSuspensionState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSuspensionState
```

## Public Members

<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: readonly number[]` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — Strut length (m) and signed extension rate (m/s).
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-compression"></a>
- `readonly compression: number` — Guided spring target (or nominal travel reference with a shock) minus hub length, m.
<a id="member-springforce"></a>
- `readonly springForce: number` — Spring plus damper thrust along its own axis, positive in compression (N).
<a id="member-stopforce"></a>
- `readonly stopForce: number` — End-stop force along the guide, positive away from chassis (N).
<a id="member-stops"></a>
- `readonly stops?: VehicleStopState` — Compliant part of the guide stop force, if configured.
<a id="member-force"></a>
- `readonly force: readonly number[]` — Total suspension force on the carrier, including direct pickups, in world axes (N).
<a id="member-linkage"></a>
- `readonly linkage?: VehicleWishboneState` — Link deflections and loads for an optional double-wishbone assembly.
<a id="member-macpherson"></a>
- `readonly macPherson?: VehicleMacPhersonState` — *Unverified: no doc comment*
<a id="member-trailing"></a>
- `readonly trailing?: VehicleTrailingArmState` — Rear arm motion, alignment and reactions at both attachments.
<a id="member-leaf"></a>
- `readonly leaf?: VehicleLeafAxleState` — Shared axle motion, guide reactions and this hub attachment.
<a id="member-threelink"></a>
- `readonly threeLink?: VehicleThreeLinkAxleState` — Three-link rear tube motion, bearing alignment and link reactions.
<a id="member-damper"></a>
- `readonly damper?: VehicleShockState` — Offset spring-damper kinematics and reaction, if configured.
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
- Source [`functions/src/vehicle-suspension.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-suspension.ts#L164)

<!-- END GENERATED -->
