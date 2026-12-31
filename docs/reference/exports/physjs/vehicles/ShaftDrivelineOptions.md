[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ShaftDrivelineOptions

# ShaftDrivelineOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-driveline.ts#L47)

**Usage**

```ts
interface ShaftDrivelineOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftDrivelineOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftDrivelineOptions
```

## Public Members

<a id="member-front"></a>
- `readonly front?: DrivenAxleOptions` — Include exactly the axles driven by frontDrive.
<a id="member-rear"></a>
- `readonly rear?: DrivenAxleOptions` — *Unverified: no doc comment*
<a id="member-inputflex"></a>
- `readonly inputFlex?: ShaftFlexOptions` — Optional coupling between the transmission output and a new driven shaft.
<a id="member-flexintegration"></a>
- `readonly flexIntegration?: "implicit" | "sampled"` — Implicit end torque (default) or an entering sample held throughout each step.
<a id="member-centerlockingtorque"></a>
- `readonly centerLockingTorque?: number` — Clutch between the two propeller shafts, N m. All-wheel drive only.

## See Also

[`ConicalGearState`](ConicalGearState.md) · [`DifferentialLocks`](DifferentialLocks.md) · [`DrivenAxleOptions`](DrivenAxleOptions.md) · [`ShaftDrivelineInput`](ShaftDrivelineInput.md) · [`ShaftDrivelineResult`](ShaftDrivelineResult.md) · [`ShaftDrivelineStand`](ShaftDrivelineStand.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-driveline.ts#L47)

<!-- END GENERATED -->
