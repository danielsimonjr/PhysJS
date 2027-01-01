[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleRockerBogie

# VehicleRockerBogie

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-rocker-bogie.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-rocker-bogie.ts#L80)

**Usage**

```ts
interface VehicleRockerBogie
```

Installed physical rocker-bogie suspension handles and wheel-to-arm hub bindings.

## Import

```ts
import type { VehicleRockerBogie } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleRockerBogie
```

## Public Members

<a id="member-bogieaxles"></a>
- `readonly bogieAxles: "midRear" | "frontMid"` — *Unverified: no doc comment*
<a id="member-left"></a>
- `readonly left: VehicleRockerBogieSideHandles` — *Unverified: no doc comment*
<a id="member-right"></a>
- `readonly right: VehicleRockerBogieSideHandles` — *Unverified: no doc comment*
<a id="member-wheels"></a>
- `readonly wheels: readonly { readonly body: BodyHandle; readonly localHub: readonly number[]; }[]` — Six wheel hub attachments in standard vehicle order (FL, FR, ML, MR, RL, RR).

## See Also

[`getVehicleRockerBogieState`](getVehicleRockerBogieState.md) · [`VehicleRockerBogieLinkOptions`](VehicleRockerBogieLinkOptions.md) · [`VehicleRockerBogieOptions`](VehicleRockerBogieOptions.md) · [`VehicleRockerBogieSideHandles`](VehicleRockerBogieSideHandles.md) · [`VehicleRockerBogieSideState`](VehicleRockerBogieSideState.md) · [`VehicleRockerBogieState`](VehicleRockerBogieState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-rocker-bogie.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-rocker-bogie.ts#L80)

<!-- END GENERATED -->
