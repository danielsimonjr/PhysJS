[PhysJS Reference](../../index.md) / [World](index.md) / setBodyType

# setBodyType

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:168`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L168)

**Usage**

```ts
setBodyType(world, body, type, options)
```

Change the motion model. Returning to dynamic derives fresh mass from the current shapes.

## Import

```ts
import { setBodyType } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setBodyType(world: World, body: BodyHandle, type: BodyTypeName, options?: SetBodyTypeOptions): void
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L168`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L168)

<!-- END GENERATED -->
