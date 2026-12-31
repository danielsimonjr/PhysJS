[PhysJS Reference](../../index.md) / [Continuum](index.md) / createWebGPUCoupledFluidStepper

# createWebGPUCoupledFluidStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/webgpu.ts:181`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/webgpu.ts#L181)

**Usage**

```ts
createWebGPUCoupledFluidStepper(device)
```

Compile an asynchronous two-way SPH stepper. The device computes marker reactions and fluid motion, the supplied synchronous stepper advances the rigid world. Final density is evaluated at the new poses before committing.

## Import

```ts
import { createWebGPUCoupledFluidStepper } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createWebGPUCoupledFluidStepper(device: ParticleDevice): Promise<(s: FluidCoupling, dt: number, rigid?: typeof step) => Promise<FluidCouplingReport>>
```

## See Also

[`createWebGPUParticleStepper`](createWebGPUParticleStepper.md) · [`ParticleDevice`](ParticleDevice.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/webgpu.ts#L181`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/webgpu.ts#L181)

<!-- END GENERATED -->
