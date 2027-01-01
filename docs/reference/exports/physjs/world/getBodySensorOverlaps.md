[PhysJS Reference](../../index.md) / [World](index.md) / getBodySensorOverlaps

# getBodySensorOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:156`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/observations.ts#L156)

**Usage**

```ts
getBodySensorOverlaps(world, body)
```

All active sensor overlap pairs involving any collider owned by `body` from the last sensor pass.

## Import

```ts
import { getBodySensorOverlaps } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getBodySensorOverlaps(world: World, body: BodyHandle): BodySensorOverlap[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`BodySensorOverlap`](BodySensorOverlap.md) · [`getBodyContacts`](getBodyContacts.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L156`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/observations.ts#L156)

<!-- END GENERATED -->
