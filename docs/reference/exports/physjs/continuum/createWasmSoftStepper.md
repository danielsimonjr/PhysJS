[PhysJS Reference](../../index.md) / [Continuum](index.md) / createWasmSoftStepper

# createWasmSoftStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-step.ts:458`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-step.ts#L458)

**Usage**

```ts
createWasmSoftStepper(options?)
```

Compile the AssemblyScript integrator once and reuse it for coupled steps.

## Import

```ts
import { createWasmSoftStepper } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createWasmSoftStepper(options?: WasmOptions): typeof stepSoftBodies & { readonly simd: boolean; }
```

## See Also

[`SoftStepOptions`](SoftStepOptions.md) · [`SoftStepReport`](SoftStepReport.md) · [`stepSoftBodies`](stepSoftBodies.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-step.ts#L458`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-step.ts#L458)

<!-- END GENERATED -->
