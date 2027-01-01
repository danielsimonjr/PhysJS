[PhysJS Reference](../../index.md) / [World](index.md) / getWorldSolverOptions

# getWorldSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:312`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L312)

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

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`MassPropertiesOptions`](MassPropertiesOptions.md) · [`setAxisLocks`](setAxisLocks.md) · [`SetAxisLocksOptions`](SetAxisLocksOptions.md) · [`setBodyType`](setBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L312`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L312)

<!-- END GENERATED -->
