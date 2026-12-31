[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepFluid

# stepFluid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid.ts:185`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/fluid.ts#L185)

**Usage**

```ts
stepFluid(s, dt, substeps)
```

Advance equal substeps and publish pressure and density at the final positions.

## Import

```ts
import { stepFluid } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function stepFluid(s: Fluid, dt: number, substeps?: number): void
```

## See Also

[`createFluid`](createFluid.md) · [`Fluid`](Fluid.md) · [`FluidBounds`](FluidBounds.md) · [`FluidOptions`](FluidOptions.md) · [`fluidTimeStep`](fluidTimeStep.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid.ts#L185`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/fluid.ts#L185)

<!-- END GENERATED -->
