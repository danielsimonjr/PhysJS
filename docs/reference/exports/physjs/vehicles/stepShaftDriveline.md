[PhysJS Reference](../../index.md) / [Vehicles](index.md) / stepShaftDriveline

# stepShaftDriveline

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:414`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-driveline.ts#L414)

**Usage**

```ts
stepShaftDriveline(stand, input, dt)
```

Advance the shaft stand without hidden history. Feed back wheelSpeeds and, for flexible sections, flexState. Clutches are phase independent.

## Import

```ts
import { stepShaftDriveline } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepShaftDriveline(stand: ShaftDrivelineStand, input: ShaftDrivelineInput, dt: number): ShaftDrivelineResult
```

## See Also

[`ConicalGearState`](ConicalGearState.md) · [`DifferentialLocks`](DifferentialLocks.md) · [`DrivenAxleOptions`](DrivenAxleOptions.md) · [`ShaftDrivelineInput`](ShaftDrivelineInput.md) · [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) · [`ShaftDrivelineResult`](ShaftDrivelineResult.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L414`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-driveline.ts#L414)

<!-- END GENERATED -->
