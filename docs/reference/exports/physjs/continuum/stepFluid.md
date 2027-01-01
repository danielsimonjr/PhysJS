[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepFluid

# stepFluid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid.ts:185`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/fluid.ts#L185)

**Usage**

```ts
stepFluid(s, dt, substeps?)
```

Advance equal substeps and publish pressure and density at the final positions.

## Import

```ts
import { stepFluid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepFluid(s: Fluid, dt: number, substeps?: number): void
```

## See Also

[`createFluid`](createFluid.md) · [`Fluid`](Fluid.md) · [`FluidBounds`](FluidBounds.md) · [`FluidOptions`](FluidOptions.md) · [`fluidTimeStep`](fluidTimeStep.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid.ts#L185`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/fluid.ts#L185)

<!-- END GENERATED -->
