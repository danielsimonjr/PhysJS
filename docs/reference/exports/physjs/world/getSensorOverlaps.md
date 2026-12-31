[PhysJS Reference](../../index.md) / [World](index.md) / getSensorOverlaps

# getSensorOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L137)

**Usage**

```ts
getSensorOverlaps(world, sensor)
```

Live visitors observed in the last sensor pass. This does not re-run the application filter.

## Import

```ts
import { getSensorOverlaps } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getSensorOverlaps(world: World, sensor: ColliderHandle): ColliderHandle[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`getBodyContacts`](getBodyContacts.md) · [`getColliderContacts`](getColliderContacts.md) · [`querySensorOverlaps`](querySensorOverlaps.md) · [`RigidStepReport`](RigidStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L137)

<!-- END GENERATED -->
