[PhysJS Reference](../../index.md) / [WebAssembly](index.md) / WasmStepper

# WasmStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/wasm.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/wasm.ts#L35)

**Usage**

```ts
type WasmStepper
```

Stepper backed by a WebAssembly instance.

## Import

```ts
import type { WasmStepper } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type WasmStepper = typeof step & {
  readonly simd: boolean;
  /** Independent constraint pairs projected in the most recent call. */
  readonly constraintPairs: number;
};
```

## See Also

[`createWasmStepper`](createWasmStepper.md) · [`WasmOptions`](WasmOptions.md)

## Reference

- [Public API index](../../../API.md)
- [WebAssembly category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/wasm.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/wasm.ts#L35)

<!-- END GENERATED -->
