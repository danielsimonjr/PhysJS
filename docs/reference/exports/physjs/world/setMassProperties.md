[PhysJS Reference](../../index.md) / [World](index.md) / setMassProperties

# setMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:244`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L244)

**Usage**

```ts
setMassProperties(world, body, mass, inertia, options)
```

Override collider-derived mass and inertia until the next mass-bearing collider edit.

## Import

```ts
import { setMassProperties } from '@danielsimonjr/physjs';
```

## Details

- Accepts `mass === 0` or `Infinity` for spin-only dynamic bodies (`inverseMass === 0`), diagonal principal moments (including `0` or `Infinity` entries for locked/singular axes), and full symmetric positive-semidefinite 3x3 inertia tensors (9 row-major entries in 3D), which are diagonalized into principal moments and the body's mass frame.

### TypeScript signatures

```ts
function setMassProperties(world: World, body: BodyHandle, mass: number, inertia: NumericInput, options?: MassPropertiesOptions): void
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L244`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L244)

<!-- END GENERATED -->
