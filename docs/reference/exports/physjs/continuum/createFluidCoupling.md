[PhysJS Reference](../../index.md) / [Continuum](index.md) / createFluidCoupling

# createFluidCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:71`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/fluid-boundary.ts#L71)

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
- Source [`functions/src/continuum/fluid-boundary.ts#L71`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/fluid-boundary.ts#L71)

<!-- END GENERATED -->
