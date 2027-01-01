[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi3ModelExchange

# startFmi3ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/exchange.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/exchange.ts#L77)

**Usage**

```ts
startFmi3ModelExchange(model, unit, settings)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { startFmi3ModelExchange } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function startFmi3ModelExchange(model: Fmi3ExchangeDescription, unit: Fmi3ModelExchange, settings: FmiExchangeSettings): { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi3ExchangeDescription; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }
```

## See Also

[`Fmi2ModelExchange`](Fmi2ModelExchange.md) · [`Fmi3ModelExchange`](Fmi3ModelExchange.md) · [`FmiEventUpdate`](FmiEventUpdate.md) · [`FmiExchangeSettings`](FmiExchangeSettings.md) · [`startFmi2ModelExchange`](startFmi2ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/exchange.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/exchange.ts#L77)

<!-- END GENERATED -->
