[PhysJS Reference](../../index.md) / [Dynamics](index.md) / wakeBody

# wakeBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/sleep.ts:121`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/sleep.ts#L121)

**Usage**

```ts
wakeBody(world, body)
```

Wakes a body (queueing `wake` if it slept) and restarts its sleep timer.

## Import

```ts
import { wakeBody } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function wakeBody(world: World, body: BodyHandle): void
```

## See Also

[`isSleeping`](isSleeping.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/sleep.ts#L121`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/sleep.ts#L121)

<!-- END GENERATED -->
