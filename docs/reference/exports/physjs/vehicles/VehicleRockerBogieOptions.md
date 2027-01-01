[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleRockerBogieOptions

# VehicleRockerBogieOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-rocker-bogie.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-rocker-bogie.ts#L42)

**Usage**

```ts
interface VehicleRockerBogieOptions
```

Physical 6-wheel rocker-bogie linkage with a bilateral differential bar between left and right rockers.

## Import

```ts
import type { VehicleRockerBogieOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleRockerBogieOptions
```

## Public Members

<a id="member-rocker"></a>
- `readonly rocker: VehicleRockerBogieLinkOptions` — *Unverified: no doc comment*
<a id="member-bogie"></a>
- `readonly bogie: VehicleRockerBogieLinkOptions` — *Unverified: no doc comment*
<a id="member-bogieaxles"></a>
- `readonly bogieAxles?: "midRear" | "frontMid"` — Which axle pair is carried by the bogie: 'midRear' (default: Curiosity/Perseverance/MER) or 'frontMid' (Sojourner).
<a id="member-differentialbacklash"></a>
- `readonly differentialBacklash?: number` — Optional differential bar backlash half-width in radians. Defaults to 0.
<a id="member-tiredamping"></a>
- `readonly tireDamping?: number` — Normal tire radial damping when using tread tires (N s/m). Defaults to 0.

## See Also

[`getVehicleRockerBogieState`](getVehicleRockerBogieState.md) · [`VehicleRockerBogie`](VehicleRockerBogie.md) · [`VehicleRockerBogieLinkOptions`](VehicleRockerBogieLinkOptions.md) · [`VehicleRockerBogieSideHandles`](VehicleRockerBogieSideHandles.md) · [`VehicleRockerBogieSideState`](VehicleRockerBogieSideState.md) · [`VehicleRockerBogieState`](VehicleRockerBogieState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-rocker-bogie.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-rocker-bogie.ts#L42)

<!-- END GENERATED -->
