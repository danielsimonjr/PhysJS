[PhysJS Reference](../../index.md) / [Continuum](index.md) / createWebGPUParticleStepper

# createWebGPUParticleStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/webgpu.ts:173`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/webgpu.ts#L173)

**Usage**

```ts
createWebGPUParticleStepper(device)
```

Compile once per application-owned device. All substeps execute on WebGPU with a single final readback. The original state is updated only on success.

## Import

```ts
import { createWebGPUParticleStepper } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createWebGPUParticleStepper(device: ParticleDevice): Promise<(state: State, dt: number, substeps?: number) => Promise<void>>
```

## See Also

[`createWebGPUCoupledFluidStepper`](createWebGPUCoupledFluidStepper.md) · [`ParticleDevice`](ParticleDevice.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/webgpu.ts#L173`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/webgpu.ts#L173)

<!-- END GENERATED -->
