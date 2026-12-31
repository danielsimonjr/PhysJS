[PhysJS Reference](../../index.md) / [WebAssembly](index.md) / createWasmStepper

# createWasmStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/wasm.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/wasm.ts#L60)

**Usage**

```ts
createWasmStepper(options)
```

Compiles the embedded AssemblyScript integrator once. Reuse the returned function like step(world, dt). Use step directly if the runtime blocks WASM.

## Import

```ts
import { createWasmStepper } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createWasmStepper(options?: WasmOptions): WasmStepper
```

## See Also

[`WasmOptions`](WasmOptions.md) · [`WasmStepper`](WasmStepper.md)

## Reference

- [Public API index](../../../API.md)
- [WebAssembly category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/wasm.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/wasm.ts#L60)

<!-- END GENERATED -->
