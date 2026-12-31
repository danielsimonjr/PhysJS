[PhysJS Reference](../../index.md) / [World](index.md) / getColliderContacts

# getColliderContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L131)

**Usage**

```ts
getColliderContacts(world, collider)
```

List active contacts for the specified live collider.

## Import

```ts
import { getColliderContacts } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getColliderContacts(world: World, collider: ColliderHandle): ActiveContact[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`getBodyContacts`](getBodyContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`querySensorOverlaps`](querySensorOverlaps.md) · [`RigidStepReport`](RigidStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L131)

<!-- END GENERATED -->
