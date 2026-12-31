[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ShaftDrivelineInput

# ShaftDrivelineInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:387`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-driveline.ts#L387)

**Usage**

```ts
interface ShaftDrivelineInput
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftDrivelineInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftDrivelineInput
```

## Public Members

<a id="member-wheelspeeds"></a>
- `readonly wheelSpeeds: NumericInput` — Entering wheel speeds in rad/s, front left, front right, rear left, rear right.
<a id="member-inputtorque"></a>
- `readonly inputTorque: number` — Applied longitudinal input torque in N m.
<a id="member-housingtorque"></a>
- `readonly housingTorque?: NumericInput` — Torque applied directly to the case [X,Y,Z] in N m, e.g. [0,0,-inputTorque].
<a id="member-roadtorques"></a>
- `readonly roadTorques: NumericInput` — Signed external spindle loads in N m in the same order.
<a id="member-brakelimits"></a>
- `readonly brakeLimits?: NumericInput` — Optional nonnegative service-brake capacities in wheel order, N m.
<a id="member-differentiallocks"></a>
- `readonly differentialLocks?: DifferentialLocks` — *Unverified: no doc comment*
<a id="member-flexstate"></a>
- `readonly flexState?: ShaftFlexState` — Feed back all flexible section states from the previous step. Defaults to zero.

## See Also

[`ConicalGearState`](ConicalGearState.md) · [`DifferentialLocks`](DifferentialLocks.md) · [`DrivenAxleOptions`](DrivenAxleOptions.md) · [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) · [`ShaftDrivelineResult`](ShaftDrivelineResult.md) · [`ShaftDrivelineStand`](ShaftDrivelineStand.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L387`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-driveline.ts#L387)

<!-- END GENERATED -->
