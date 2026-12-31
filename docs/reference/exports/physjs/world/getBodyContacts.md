[PhysJS Reference](../../index.md) / [World](index.md) / getBodyContacts

# getBodyContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L125)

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

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`querySensorOverlaps`](querySensorOverlaps.md) · [`RigidStepReport`](RigidStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L125)

<!-- END GENERATED -->
