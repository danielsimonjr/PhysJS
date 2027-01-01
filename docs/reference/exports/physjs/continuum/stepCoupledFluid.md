[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepCoupledFluid

# stepCoupledFluid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:309`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/fluid-boundary.ts#L309)

**Usage**

```ts
stepCoupledFluid(s, dt, advance)
```

Advance fluid and rigid bodies once using two-way no-slip boundary forces. Pass a synchronous WASM stepper to integrate the rigid part in AssemblyScript.

## Import

```ts
import { stepCoupledFluid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepCoupledFluid(s: FluidCoupling, dt: number, advance?: typeof step): FluidCouplingReport
```

## See Also

[`createFluidCoupling`](createFluidCoupling.md) · [`FluidBoundary`](FluidBoundary.md) · [`FluidBoundaryLoad`](FluidBoundaryLoad.md) · [`FluidCoupling`](FluidCoupling.md) · [`FluidCouplingReport`](FluidCouplingReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-boundary.ts#L309`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/fluid-boundary.ts#L309)

<!-- END GENERATED -->
