[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleLeafAxle

# VehicleLeafAxle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-leaf.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-leaf.ts#L39)

**Usage**

```ts
interface VehicleLeafAxle
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleLeafAxle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleLeafAxle
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — Shared axle tube and chassis guide, the same handles on both rear corners.
<a id="member-guide"></a>
- `readonly guide: JointHandle` — *Unverified: no doc comment*
<a id="member-carrier"></a>
- `readonly carrier: JointHandle` — This side's fixed connection from the tube to the non-spinning carrier.

## See Also

[`VehicleLeafAxleOptions`](VehicleLeafAxleOptions.md) · [`VehicleLeafAxleState`](VehicleLeafAxleState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-leaf.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-leaf.ts#L39)

<!-- END GENERATED -->
