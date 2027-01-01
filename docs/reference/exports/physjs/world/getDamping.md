[PhysJS Reference](../../index.md) / [World](index.md) / getDamping

# getDamping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:296`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/mobility.ts#L296)

**Usage**

```ts
getDamping(world, body)
```

Read linear and angular damping coefficients (1/s) for a body.

## Import

```ts
import { getDamping } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getDamping(world: World, body: BodyHandle): { linear: number; angular: number; }
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md) · [`MassPropertiesOptions`](MassPropertiesOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L296`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/mobility.ts#L296)

<!-- END GENERATED -->
