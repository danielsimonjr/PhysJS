[PhysJS Reference](../../index.md) / [World](index.md) / SetBodyTypeOptions

# SetBodyTypeOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:49`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L49)

**Usage**

```ts
interface SetBodyTypeOptions
```

Options for setBodyType.

## Import

```ts
import type { SetBodyTypeOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SetBodyTypeOptions
```

## Public Members

<a id="member-preservelocks"></a>
- `readonly preserveLocks?: boolean` — Preserve existing motion locks across body type transitions instead of clearing them. They also act on a `kinematic-velocity` body. Default false.

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L49`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L49)

<!-- END GENERATED -->
