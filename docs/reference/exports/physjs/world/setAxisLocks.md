[PhysJS Reference](../../index.md) / [World](index.md) / setAxisLocks

# setAxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L57)

**Usage**

```ts
setAxisLocks(world, body, locks, options)
```

Replace the body's world-axis locks, clearing omitted axes.

## Import

```ts
import { setAxisLocks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setAxisLocks(world: World, body: BodyHandle, locks: AxisLocks, options?: SetAxisLocksOptions): void
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L57)

<!-- END GENERATED -->
