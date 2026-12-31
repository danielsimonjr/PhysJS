[PhysJS Reference](../../index.md) / [World](index.md) / setMassProperties

# setMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/mobility.ts#L164)

**Usage**

```ts
setMassProperties(world, body, mass, inertia)
```

Override collider-derived values until the next mass-bearing collider edit.

## Import

```ts
import { setMassProperties } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setMassProperties(world: World, body: BodyHandle, mass: number, inertia: NumericInput): void
```

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`setAxisLocks`](setAxisLocks.md) · [`setBodyType`](setBodyType.md) · [`setDamping`](setDamping.md) · [`setGravity`](setGravity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/mobility.ts#L164)

<!-- END GENERATED -->
