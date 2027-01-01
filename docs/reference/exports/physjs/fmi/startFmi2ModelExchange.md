[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi2ModelExchange

# startFmi2ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/exchange.ts:68`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/exchange.ts#L68)

**Usage**

```ts
startFmi2ModelExchange(model, unit, settings)
```

Integrate a model exchange component with held scalar inputs and localized events.

## Import

```ts
import { startFmi2ModelExchange } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function startFmi2ModelExchange(model: Fmi2Description, unit: Fmi2ModelExchange, settings: FmiExchangeSettings): { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi2Description; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }
```

## See Also

[`Fmi2ModelExchange`](Fmi2ModelExchange.md) · [`Fmi3ModelExchange`](Fmi3ModelExchange.md) · [`FmiEventUpdate`](FmiEventUpdate.md) · [`FmiExchangeSettings`](FmiExchangeSettings.md) · [`startFmi3ModelExchange`](startFmi3ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/exchange.ts#L68`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/exchange.ts#L68)

<!-- END GENERATED -->
