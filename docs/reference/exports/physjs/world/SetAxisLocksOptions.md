[PhysJS Reference](../../index.md) / [World](index.md) / SetAxisLocksOptions

# SetAxisLocksOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L38)

**Usage**

```ts
interface SetAxisLocksOptions
```

Options for setAxisLocks.

## Import

```ts
import type { SetAxisLocksOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SetAxisLocksOptions
```

## Public Members

<a id="member-allowprescribed"></a>
- `readonly allowPrescribed?: boolean` — Allow storing locks on static or kinematic bodies. They stop a `kinematic-velocity` body on the locked axes at once. A `kinematic-position` body still reaches its target. Keep them through a later type change with SetBodyTypeOptions.preserveLocks. Default false.

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L38)

<!-- END GENERATED -->
