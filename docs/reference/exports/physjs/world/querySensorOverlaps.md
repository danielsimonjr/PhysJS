[PhysJS Reference](../../index.md) / [World](index.md) / querySensorOverlaps

# querySensorOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:150`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/observations.ts#L150)

**Usage**

```ts
querySensorOverlaps(world, sensor, filter, options)
```

Re-test a sensor at the current poses, after integration or a teleport. Supply the same filter as the step to reproduce application exclusions. Use includeJointExcluded to check sensors on joined bodies as in Box frame-end sampling.

## Import

```ts
import { querySensorOverlaps } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function querySensorOverlaps(world: World, sensor: ColliderHandle, filter?: StepHooks["filter"], options?: { readonly includeJointExcluded?: boolean; }): ColliderHandle[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`getBodyContacts`](getBodyContacts.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`RigidStepReport`](RigidStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L150`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/observations.ts#L150)

<!-- END GENERATED -->
