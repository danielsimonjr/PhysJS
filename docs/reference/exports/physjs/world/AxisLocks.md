[PhysJS Reference](../../index.md) / [World](index.md) / AxisLocks

# AxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/mobility.ts#L25)

**Usage**

```ts
interface AxisLocks
```

Restrictions on body motion by axis.

## Import

```ts
import type { AxisLocks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AxisLocks
```

## Public Members

<a id="member-translation"></a>
- `readonly translation?: readonly boolean[]` — One flag per world axis.
<a id="member-rotation"></a>
- `readonly rotation?: boolean | readonly boolean[]` — Lock every rotation or select world axes [x, y, z] in 3D, [z] in 2D.

## See Also

[`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md) · [`MassPropertiesOptions`](MassPropertiesOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/mobility.ts#L25)

<!-- END GENERATED -->
