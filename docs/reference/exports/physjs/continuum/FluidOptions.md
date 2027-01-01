[PhysJS Reference](../../index.md) / [Continuum](index.md) / FluidOptions

# FluidOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/fluid.ts#L13)

**Usage**

```ts
interface FluidOptions
```

Initial state and controls for a fluid model.

## Import

```ts
import type { FluidOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FluidOptions
```

## Public Members

<a id="member-positions"></a>
- `readonly positions: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-velocities"></a>
- `readonly velocities?: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-particlemass"></a>
- `readonly particleMass: number` — Uniform particle mass in kg.
<a id="member-radius"></a>
- `readonly radius: number` — Smoothing support radius h in metres.
<a id="member-restdensity"></a>
- `readonly restDensity: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Equation of state coefficient c² in m²/s².
<a id="member-viscosity"></a>
- `readonly viscosity?: number` — Dynamic viscosity in Pa s.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-bounds"></a>
- `readonly bounds?: FluidBounds` — *Unverified: no doc comment*

## See Also

[`createFluid`](createFluid.md) · [`Fluid`](Fluid.md) · [`FluidBounds`](FluidBounds.md) · [`fluidTimeStep`](fluidTimeStep.md) · [`stepFluid`](stepFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/fluid.ts#L13)

<!-- END GENERATED -->
