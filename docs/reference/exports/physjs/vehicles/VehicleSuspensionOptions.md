[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSuspensionOptions

# VehicleSuspensionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:118`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-suspension.ts#L118)

**Usage**

```ts
interface VehicleSuspensionOptions
```

One sprung carrier per wheel. The chassis mass excludes carriers and any arms.

## Import

```ts
import type { VehicleSuspensionOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSuspensionOptions
```

## Public Members

<a id="member-unsprungmass"></a>
- `readonly unsprungMass: number` — Mass per carrier including the wheel and upright, kg.
<a id="member-inertia"></a>
- `readonly inertia: readonly number[]` — Carrier principal moments about the chassis axes in kg m². Wheel spin remains separate.
<a id="member-tiredamping"></a>
- `readonly tireDamping?: number` — Normal tyre damping in N s/m, separate from the suspension damper. Defaults to zero.
<a id="member-initiallength"></a>
- `readonly initialLength?: number` — Initial distance below the mount in m. Defaults to restLength.
<a id="member-limits"></a>
- `readonly limits?: readonly number[]` — Minimum and maximum strut length in m. Defaults to [0, restLength].
<a id="member-stops"></a>
- `readonly stops?: Readonly<Partial<Record<"bump" | "rebound", { readonly length: number; readonly curve: readonly (readonly number[])[]; }>>>` — Passive bump and rebound buffers evaluated on the projected strut length.
<a id="member-wishbone"></a>
- `readonly wishbone?: VehicleWishboneOptions` — Two physical control arms and an upright in place of a sliding guide.
<a id="member-frontmacpherson"></a>
- `readonly frontMacPherson?: VehicleMacPhersonOptions` — Replace the front suspension with telescoping struts. Requires steering.
<a id="member-reartrailingarm"></a>
- `readonly rearTrailingArm?: VehicleTrailingArmOptions` — Replace rear guides or rear wishbones and shocks with two independent swept arms and their own coilovers.
<a id="member-rearthreelinkaxle"></a>
- `readonly rearThreeLinkAxle?: VehicleThreeLinkAxleOptions` — A rigid rear tube carried by two lower rods and a hinged triangular upper arm.
<a id="member-rearleafaxle"></a>
- `readonly rearLeafAxle?: VehicleLeafAxleOptions` — Couple both rear carriers on a single sprung beam. Select at most one rear override.
<a id="member-shock"></a>
- `readonly shock?: VehicleShockOptions` — Replace the guided spring by an axial spring-damper between two physical eyes.
<a id="member-antiroll"></a>
- `readonly antiRoll?: VehicleAxles<VehicleAntiRollOptions>` — Independent settings for the front and rear torsion bars.
<a id="member-steering"></a>
- `readonly steering?: VehicleSteeringOptions` — Front rack and tie rods, replacing prescribed steering on physical uprights.

## See Also

[`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`detachVehicleSuspension`](detachVehicleSuspension.md) · [`getVehicleAntiRollState`](getVehicleAntiRollState.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`setVehicleEnabled`](setVehicleEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L118`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-suspension.ts#L118)

<!-- END GENERATED -->
