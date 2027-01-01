[PhysJS Reference](../../index.md) / [Continuum](index.md) / FluidBounds

# FluidBounds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/fluid.ts#L5)

**Usage**

```ts
interface FluidBounds
```

Spatial limits for fluid particles.

## Import

```ts
import type { FluidBounds } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FluidBounds
```

## Public Members

<a id="member-min"></a>
- `readonly min: readonly number[]` — Allowed range of particle centres in metres.
<a id="member-max"></a>
- `readonly max: readonly number[]` — *Unverified: no doc comment*
<a id="member-restitution"></a>
- `readonly restitution?: number` — *Unverified: no doc comment*

## See Also

[`createFluid`](createFluid.md) · [`Fluid`](Fluid.md) · [`FluidOptions`](FluidOptions.md) · [`fluidTimeStep`](fluidTimeStep.md) · [`stepFluid`](stepFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/fluid.ts#L5)

<!-- END GENERATED -->
