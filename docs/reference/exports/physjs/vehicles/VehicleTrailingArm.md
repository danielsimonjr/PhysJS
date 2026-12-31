[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTrailingArm

# VehicleTrailingArm

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-trailing.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle-trailing.ts#L40)

**Usage**

```ts
interface VehicleTrailingArm
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleTrailingArm } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface VehicleTrailingArm
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-pivot"></a>
- `readonly pivot: JointHandle` — Chassis to arm revolute joint.
<a id="member-carrier"></a>
- `readonly carrier: JointHandle` — Fixed attachment from the arm to the non-spinning wheel carrier.

## See Also

[`VehicleTrailingArmOptions`](VehicleTrailingArmOptions.md) · [`VehicleTrailingArmState`](VehicleTrailingArmState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-trailing.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle-trailing.ts#L40)

<!-- END GENERATED -->
