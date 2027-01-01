[PhysJS Reference](../../index.md) / [Continuum](index.md) / fluidTimeStep

# fluidTimeStep

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid.ts:205`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/fluid.ts#L205)

**Usage**

```ts
fluidTimeStep(s)
```

Acoustic and viscous timestep estimate. Strong external forces may require a shorter step.

## Import

```ts
import { fluidTimeStep } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function fluidTimeStep(s: Fluid): number
```

## See Also

[`createFluid`](createFluid.md) · [`Fluid`](Fluid.md) · [`FluidBounds`](FluidBounds.md) · [`FluidOptions`](FluidOptions.md) · [`stepFluid`](stepFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid.ts#L205`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/fluid.ts#L205)

<!-- END GENERATED -->
