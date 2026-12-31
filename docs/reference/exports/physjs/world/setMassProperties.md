[PhysJS Reference](../../index.md) / [World](index.md) / setMassProperties

# setMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mobility.ts#L164)

**Usage**

```ts
setMassProperties(world, body, mass, inertia)
```

Override collider-derived values until the next mass-bearing collider edit.

## Import

```ts
import { setMassProperties } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setMassProperties(world: World, body: BodyHandle, mass: number, inertia: NumericInput): void
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`setAxisLocks`](setAxisLocks.md) · [`setBodyType`](setBodyType.md) · [`setDamping`](setDamping.md) · [`setGravity`](setGravity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mobility.ts#L164)

<!-- END GENERATED -->
