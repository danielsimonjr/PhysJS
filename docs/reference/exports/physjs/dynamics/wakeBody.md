[PhysJS Reference](../../index.md) / [Dynamics](index.md) / wakeBody

# wakeBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/sleep.ts:171`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/sleep.ts#L171)

**Usage**

```ts
wakeBody(world, body)
```

Wakes a body (queueing `wake` if it slept) and restarts its sleep timer.

## Import

```ts
import { wakeBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function wakeBody(world: World, body: BodyHandle): void
```

## See Also

[`isSleeping`](isSleeping.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/sleep.ts#L171`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/sleep.ts#L171)

<!-- END GENERATED -->
