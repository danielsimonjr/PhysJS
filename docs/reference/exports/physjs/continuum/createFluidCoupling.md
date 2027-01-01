[PhysJS Reference](../../index.md) / [Continuum](index.md) / createFluidCoupling

# createFluidCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:71`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/fluid-boundary.ts#L71)

**Usage**

```ts
createFluidCoupling(world, fluid, boundaries)
```

Compile local marker coordinates. A single body may carry multiple patches.

## Import

```ts
import { createFluidCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createFluidCoupling(world: World, fluid: Fluid, boundaries: readonly FluidBoundary[]): FluidCoupling
```

## See Also

[`FluidBoundary`](FluidBoundary.md) · [`FluidBoundaryLoad`](FluidBoundaryLoad.md) · [`FluidCoupling`](FluidCoupling.md) · [`FluidCouplingReport`](FluidCouplingReport.md) · [`stepCoupledFluid`](stepCoupledFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-boundary.ts#L71`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/fluid-boundary.ts#L71)

<!-- END GENERATED -->
