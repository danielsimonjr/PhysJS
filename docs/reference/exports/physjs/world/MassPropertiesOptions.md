[PhysJS Reference](../../index.md) / [World](index.md) / MassPropertiesOptions

# MassPropertiesOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:227`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L227)

**Usage**

```ts
interface MassPropertiesOptions
```

Optional manual mass-frame and singular-inertia settings for {@link setMassProperties}.

## Import

```ts
import type { MassPropertiesOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MassPropertiesOptions
```

## Public Members

<a id="member-centerofmass"></a>
- `readonly centerOfMass?: NumericInput` — Centre of mass in the authored body frame (metres). Defaults to current frame centre.
<a id="member-singular"></a>
- `readonly singular?: SingularInertiaPolicy` — How rank-deficient 3x3 or zero-diagonal tensors are inverted. Default `'pseudoinverse'`.

## See Also

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getDamping`](getDamping.md) · [`getGravity`](getGravity.md) · [`getGravityScale`](getGravityScale.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L227`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L227)

<!-- END GENERATED -->
