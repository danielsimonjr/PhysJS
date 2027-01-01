[PhysJS Reference](../../index.md) / [World](index.md) / getWorldSolverOptions

# getWorldSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:332`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L332)

**Usage**

```ts
getWorldSolverOptions(world)
```

Return a copy of the world's resolved contact solver and sleep settings.

## Import

```ts
import { getWorldSolverOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getWorldSolverOptions(world: World): NonNullable<SolverState["options"]>
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`MassPropertiesOptions`](MassPropertiesOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L332`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L332)

<!-- END GENERATED -->
