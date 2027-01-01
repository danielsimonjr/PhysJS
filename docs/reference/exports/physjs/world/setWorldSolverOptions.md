[PhysJS Reference](../../index.md) / [World](index.md) / setWorldSolverOptions

# setWorldSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:343`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L343)

**Usage**

```ts
setWorldSolverOptions(world, patch)
```

Update world-level solver, threshold and sleep settings atomically at runtime. Disabling sleep wakes all sleeping bodies immediately; disabling warm starts clears the impulse cache.

## Import

```ts
import { setWorldSolverOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setWorldSolverOptions(world: World, patch: Partial<NonNullable<WorldOptions["solver"]>>): void
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L343`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L343)

<!-- END GENERATED -->
