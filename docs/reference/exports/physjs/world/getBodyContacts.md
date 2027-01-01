[PhysJS Reference](../../index.md) / [World](index.md) / getBodyContacts

# getBodyContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/observations.ts#L125)

**Usage**

```ts
getBodyContacts(world, body)
```

Non-sensor pairs accepted at the last detection pass. Removed and disabled shapes are omitted.

## Import

```ts
import { getBodyContacts } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getBodyContacts(world: World, body: BodyHandle): ActiveContact[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`BodySensorOverlap`](BodySensorOverlap.md) · [`getBodySensorOverlaps`](getBodySensorOverlaps.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/observations.ts#L125)

<!-- END GENERATED -->
