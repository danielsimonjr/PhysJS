[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ShaftHousingReaction

# ShaftHousingReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-housing.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-housing.ts#L14)

**Usage**

```ts
interface ShaftHousingReaction
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftHousingReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftHousingReaction
```

## Public Members

<a id="member-angularacceleration"></a>
- `readonly angularAcceleration: Vec` — Predicted velocity kick divided by dt, world axes in rad/s².
<a id="member-shaftinertiatorques"></a>
- `readonly shaftInertiaTorques: readonly number[]` — Signed inertial torques added to the relative shaft equations, in shaft state order.
<a id="member-wheelinertiatorques"></a>
- `readonly wheelInertiaTorques: readonly number[]` — Signed inertial torques added to the relative wheel equations, in wheel order.

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`AxleHalfShafts`](AxleHalfShafts.md) · [`ConicalGearState`](ConicalGearState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-housing.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-housing.ts#L14)

<!-- END GENERATED -->
