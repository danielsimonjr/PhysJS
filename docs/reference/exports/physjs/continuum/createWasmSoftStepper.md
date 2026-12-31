[PhysJS Reference](../../index.md) / [Continuum](index.md) / createWasmSoftStepper

# createWasmSoftStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-step.ts:458`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-step.ts#L458)

**Usage**

```ts
createWasmSoftStepper(options)
```

Compile the AssemblyScript integrator once and reuse it for coupled steps.

## Import

```ts
import { createWasmSoftStepper } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createWasmSoftStepper(options?: WasmOptions): typeof stepSoftBodies & { readonly simd: boolean; }
```

## See Also

[`SoftStepOptions`](SoftStepOptions.md) · [`SoftStepReport`](SoftStepReport.md) · [`stepSoftBodies`](stepSoftBodies.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-step.ts#L458`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-step.ts#L458)

<!-- END GENERATED -->
