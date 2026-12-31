[PhysJS Reference](../../index.md) / [Continuum](index.md) / createFluidCoupling

# createFluidCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:71`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/fluid-boundary.ts#L71)

**Usage**

```ts
createFluidCoupling(world, fluid, boundaries)
```

Compile local marker coordinates. A single body may carry multiple patches.

## Import

```ts
import { createFluidCoupling } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createFluidCoupling(world: World, fluid: Fluid, boundaries: readonly FluidBoundary[]): FluidCoupling
```

## See Also

[`FluidBoundary`](FluidBoundary.md) · [`FluidBoundaryLoad`](FluidBoundaryLoad.md) · [`FluidCoupling`](FluidCoupling.md) · [`FluidCouplingReport`](FluidCouplingReport.md) · [`stepCoupledFluid`](stepCoupledFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-boundary.ts#L71`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/fluid-boundary.ts#L71)

<!-- END GENERATED -->
