[PhysJS Reference](../../index.md) / [World](index.md) / MassPropertiesOptions

# MassPropertiesOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:222`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L222)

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

[`AxisLocks`](AxisLocks.md) · [`getAxisLocks`](getAxisLocks.md) · [`getWorldSolverOptions`](getWorldSolverOptions.md) · [`setAxisLocks`](setAxisLocks.md) · [`SetAxisLocksOptions`](SetAxisLocksOptions.md) · [`setBodyType`](setBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L222`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/mobility.ts#L222)

<!-- END GENERATED -->
