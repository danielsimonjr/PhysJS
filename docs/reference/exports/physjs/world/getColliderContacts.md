[PhysJS Reference](../../index.md) / [World](index.md) / getColliderContacts

# getColliderContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/observations.ts#L131)

**Usage**

```ts
getColliderContacts(world, collider)
```

List active contacts for the specified live collider.

## Import

```ts
import { getColliderContacts } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getColliderContacts(world: World, collider: ColliderHandle): ActiveContact[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`getBodyContacts`](getBodyContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`querySensorOverlaps`](querySensorOverlaps.md) · [`RigidStepReport`](RigidStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/observations.ts#L131)

<!-- END GENERATED -->
