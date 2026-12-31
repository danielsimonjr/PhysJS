[PhysJS Reference](../../index.md) / [World](index.md) / AxisLocks

# AxisLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mobility.ts#L18)

**Usage**

```ts
interface AxisLocks
```

Restrictions on body motion by axis.

## Import

```ts
import type { AxisLocks } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface AxisLocks
```

## Public Members

<a id="member-translation"></a>
- `readonly translation?: readonly boolean[]` — One flag per world axis.
<a id="member-rotation"></a>
- `readonly rotation?: boolean | readonly boolean[]` — Lock every rotation or select world axes [x, y, z] in 3D, [z] in 2D.

## See Also

[`getAxisLocks`](getAxisLocks.md) · [`setAxisLocks`](setAxisLocks.md) · [`setBodyType`](setBodyType.md) · [`setDamping`](setDamping.md) · [`setGravity`](setGravity.md) · [`setGravityScale`](setGravityScale.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/mobility.ts#L18)

<!-- END GENERATED -->
