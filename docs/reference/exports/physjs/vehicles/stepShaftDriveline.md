[PhysJS Reference](../../index.md) / [Vehicles](index.md) / stepShaftDriveline

# stepShaftDriveline

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:414`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-driveline.ts#L414)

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
- Source [`functions/src/vehicle-driveline.ts#L414`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-driveline.ts#L414)

<!-- END GENERATED -->
