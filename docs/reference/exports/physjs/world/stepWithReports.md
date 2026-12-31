[PhysJS Reference](../../index.md) / [World](index.md) / stepWithReports

# stepWithReports

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L42)

**Usage**

```ts
stepWithReports(world, dt, advance, hooks)
```

Run a rigid step and copy the frame's notifications. Pass a WASM or worker stepper as the third argument to collect the same information on other backends.

## Import

```ts
import { stepWithReports } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepWithReports(world: World, dt: number, advance: AsyncStep, hooks?: StepHooks): Promise<RigidStepReport>
function stepWithReports(world: World, dt: number, advance?: typeof step, hooks?: StepHooks): RigidStepReport
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`getBodyContacts`](getBodyContacts.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`querySensorOverlaps`](querySensorOverlaps.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L42)

<!-- END GENERATED -->
