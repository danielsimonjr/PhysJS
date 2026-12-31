[PhysJS Reference](../../index.md) / [World](index.md) / setBodyType

# setBodyType

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:126`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mobility.ts#L126)

**Usage**

```ts
setBodyType(world, body, type)
```

Change the motion model. Returning to dynamic derives fresh mass from the current shapes.

## Import

```ts
import { setBodyType } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setBodyType(world: World, body: BodyHandle, type: BodyTypeName): void
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`setAxisLocks`](setAxisLocks.md) · [`setDamping`](setDamping.md) · [`setGravity`](setGravity.md) · [`setGravityScale`](setGravityScale.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L126`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mobility.ts#L126)

<!-- END GENERATED -->
