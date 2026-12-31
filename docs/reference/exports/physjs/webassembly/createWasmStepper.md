[PhysJS Reference](../../index.md) / [WebAssembly](index.md) / createWasmStepper

# createWasmStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/wasm.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/wasm.ts#L60)

**Usage**

```ts
createWasmStepper(options)
```

Compiles the embedded AssemblyScript integrator once. Reuse the returned function like step(world, dt). Use step directly if the runtime blocks WASM.

## Import

```ts
import { createWasmStepper } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createWasmStepper(options?: WasmOptions): WasmStepper
```

## See Also

[`WasmOptions`](WasmOptions.md) · [`WasmStepper`](WasmStepper.md)

## Reference

- [Public API index](../../../API.md)
- [WebAssembly category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/wasm.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/wasm.ts#L60)

<!-- END GENERATED -->
