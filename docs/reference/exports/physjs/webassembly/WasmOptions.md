[PhysJS Reference](../../index.md) / [WebAssembly](index.md) / WasmOptions

# WasmOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/wasm.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/wasm.ts#L30)

**Usage**

```ts
interface WasmOptions
```

Settings for the WebAssembly integration kernel.

## Import

```ts
import type { WasmOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WasmOptions
```

## Public Members

<a id="member-simd"></a>
- `readonly simd?: "auto" | "off" | "required"` — Auto-select SIMD where the runtime validates the embedded kernel.

## See Also

[`createWasmStepper`](createWasmStepper.md) · [`WasmStepper`](WasmStepper.md)

## Reference

- [Public API index](../../../API.md)
- [WebAssembly category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/wasm.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/wasm.ts#L30)

<!-- END GENERATED -->
