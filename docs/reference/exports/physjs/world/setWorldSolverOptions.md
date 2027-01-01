[PhysJS Reference](../../index.md) / [World](index.md) / setWorldSolverOptions

# setWorldSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:323`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L323)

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

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md) · [`MassPropertiesOptions`](MassPropertiesOptions.md) · [`setAxisLocks`](setAxisLocks.md) · [`SetAxisLocksOptions`](SetAxisLocksOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L323`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L323)

<!-- END GENERATED -->
