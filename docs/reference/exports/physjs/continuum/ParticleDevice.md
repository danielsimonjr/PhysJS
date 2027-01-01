[PhysJS Reference](../../index.md) / [Continuum](index.md) / ParticleDevice

# ParticleDevice

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/webgpu.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/webgpu.ts#L42)

**Usage**

```ts
interface ParticleDevice
```

Device contract for the WebGPU particle stepper.

## Import

```ts
import type { ParticleDevice } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ParticleDevice
```

## Public Members

<a id="member-limits"></a>
- `readonly limits: { readonly maxBufferSize: number; readonly maxStorageBufferBindingSize: number; readonly maxComputeWorkgroupsPerDimension: number; }` — *Unverified: no doc comment*
<a id="member-queue"></a>
- `readonly queue: { writeBuffer(buffer: BufferHandle, offset: number, data: Float32Array<ArrayBuffer>): void; submit(buffers: object[]): void; }` — *Unverified: no doc comment*
<a id="member-createbuffer"></a>
- `createBuffer(desc: { size: number; usage: number; }): BufferHandle` — *Unverified: no doc comment*
<a id="member-createbindgrouplayout"></a>
- `createBindGroupLayout(desc: { entries: { binding: number; visibility: number; buffer: { type: "uniform" | "read-only-storage" | "storage"; }; }[]; }): Labelled` — *Unverified: no doc comment*
<a id="member-createpipelinelayout"></a>
- `createPipelineLayout(desc: { bindGroupLayouts: Labelled[]; }): Labelled` — *Unverified: no doc comment*
<a id="member-createshadermodule"></a>
- `createShaderModule(desc: { code: string; }): ShaderHandle` — *Unverified: no doc comment*
<a id="member-createcomputepipelineasync"></a>
- `createComputePipelineAsync(desc: { layout: Labelled | "auto"; compute: { module: ShaderHandle; entryPoint?: string; }; }): Promise<object>` — *Unverified: no doc comment*
<a id="member-createbindgroup"></a>
- `createBindGroup(desc: { layout: Labelled; entries: { binding: number; resource: { buffer: BufferHandle; }; }[]; }): Labelled` — *Unverified: no doc comment*
<a id="member-createcommandencoder"></a>
- `createCommandEncoder(): Encoder` — *Unverified: no doc comment*
<a id="member-pusherrorscope"></a>
- `pushErrorScope(filter: "validation" | "out-of-memory" | "internal"): void` — *Unverified: no doc comment*
<a id="member-poperrorscope"></a>
- `popErrorScope(): Promise<{ message: string; } | null>` — *Unverified: no doc comment*

## See Also

[`createWebGPUCoupledFluidStepper`](createWebGPUCoupledFluidStepper.md) · [`createWebGPUParticleStepper`](createWebGPUParticleStepper.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/webgpu.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/webgpu.ts#L42)

<!-- END GENERATED -->
