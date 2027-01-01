[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / applyTrackedVehicle

# applyTrackedVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:692`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tracks.ts#L692)

**Usage**

```ts
applyTrackedVehicle(world, v, input, dt, soil)
```

Advance the belts and add loads to the rigid world once before each matching step.

## Import

```ts
import { applyTrackedVehicle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyTrackedVehicle(world: World, v: TrackedVehicle, input: TrackedVehicleInput, dt: number, soil?: Soil): TrackedVehicleTelemetry
```

## See Also

[`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackContact`](TrackContact.md) · [`TrackedVehicle`](TrackedVehicle.md) · [`TrackedVehicleInput`](TrackedVehicleInput.md) · [`TrackedVehicleOptions`](TrackedVehicleOptions.md) · [`TrackedVehicleTelemetry`](TrackedVehicleTelemetry.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L692`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tracks.ts#L692)

<!-- END GENERATED -->
