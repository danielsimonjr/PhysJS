[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDrivelineOptions

# TrackDrivelineOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-differential.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/track-differential.ts#L5)

**Usage**

```ts
interface TrackDrivelineOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDrivelineOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDrivelineOptions
```

## Public Members

<a id="member-maxbias"></a>
- `readonly maxBias: number` — Maximum torque bias, at least one. One gives an open differential.
<a id="member-powertrain"></a>
- `readonly powertrain?: MappedPowertrainOptions | CVTPowertrainOptions` — Optional massless automatic or CVT. Otherwise use the signed drive rating.

## See Also

[`trackDifferential`](trackDifferential.md) · [`TrackDifferentialInput`](TrackDifferentialInput.md) · [`TrackDifferentialTelemetry`](TrackDifferentialTelemetry.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-differential.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/track-differential.ts#L5)

<!-- END GENERATED -->
