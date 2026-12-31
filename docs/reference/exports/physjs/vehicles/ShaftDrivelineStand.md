[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ShaftDrivelineStand

# ShaftDrivelineStand

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:376`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-driveline.ts#L376)

**Usage**

```ts
interface ShaftDrivelineStand
```

Driveline on a fixed or recoiling dynamometer. Positive shaft torque drives the vehicle forward.

## Import

```ts
import type { ShaftDrivelineStand } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftDrivelineStand
```

## Public Members

<a id="member-driveline"></a>
- `readonly driveline: ShaftDrivelineOptions` — *Unverified: no doc comment*
<a id="member-frontdrive"></a>
- `readonly frontDrive: number` — *Unverified: no doc comment*
<a id="member-outputinertia"></a>
- `readonly outputInertia: number` — Inertia of the driven input shaft, including any rigidly attached parts, kg m².
<a id="member-wheelinertia"></a>
- `readonly wheelInertia: number` — Spin inertia at each wheel, including parts rigidly attached to it, kg m².
<a id="member-housinginertia"></a>
- `readonly housingInertia?: NumericInput` — Locked assembly inertia [X,Y,Z] in kg m², zero for a fixed axis. Omit for a fixed stand.

## See Also

[`ConicalGearState`](ConicalGearState.md) · [`DifferentialLocks`](DifferentialLocks.md) · [`DrivenAxleOptions`](DrivenAxleOptions.md) · [`ShaftDrivelineInput`](ShaftDrivelineInput.md) · [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) · [`ShaftDrivelineResult`](ShaftDrivelineResult.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L376`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-driveline.ts#L376)

<!-- END GENERATED -->
