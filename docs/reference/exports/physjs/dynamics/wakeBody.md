[PhysJS Reference](../../index.md) / [Dynamics](index.md) / wakeBody

# wakeBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/sleep.ts:121`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/sleep.ts#L121)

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
- Source [`functions/src/dynamics/sleep.ts#L121`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/sleep.ts#L121)

<!-- END GENERATED -->
