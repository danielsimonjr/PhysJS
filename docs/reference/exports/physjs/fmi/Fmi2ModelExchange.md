[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi2ModelExchange

# Fmi2ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/exchange.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/exchange.ts#L27)

**Usage**

```ts
interface Fmi2ModelExchange
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi2ModelExchange } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi2ModelExchange
```

## Public Members

<a id="member-getdirectionalderivative"></a>
- `getDirectionalDerivative?: FmiDerivative` — *Unverified: no doc comment*
<a id="member-getrealoutputderivatives"></a>
- `getRealOutputDerivatives?(ref: Uint32Array, orders: Int32Array): Float64Array` — *Unverified: no doc comment*
<a id="member-setupexperiment"></a>
- `setupExperiment(tolerance: number | undefined, startTime: number, stopTime: number | undefined): Fmi3Status` — *Unverified: no doc comment*
<a id="member-enterinitializationmode"></a>
- `enterInitializationMode(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-exitinitializationmode"></a>
- `exitInitializationMode(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-terminate"></a>
- `terminate(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-reset"></a>
- `reset(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getfmustate"></a>
- `getFmuState?(): Uint8Array` — *Unverified: no doc comment*
<a id="member-setfmustate"></a>
- `setFmuState?(bytes: Uint8Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getreal"></a>
- `getReal(ref: Uint32Array): Float64Array` — *Unverified: no doc comment*
<a id="member-setreal"></a>
- `setReal(ref: Uint32Array, data: Float64Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getinteger"></a>
- `getInteger?(ref: Uint32Array): Int32Array` — *Unverified: no doc comment*
<a id="member-setinteger"></a>
- `setInteger?(ref: Uint32Array, data: Int32Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getboolean"></a>
- `getBoolean?(ref: Uint32Array): boolean[]` — *Unverified: no doc comment*
<a id="member-setboolean"></a>
- `setBoolean?(ref: Uint32Array, data: boolean[]): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getstring"></a>
- `getString?(ref: Uint32Array): string[]` — *Unverified: no doc comment*
<a id="member-setstring"></a>
- `setString?(ref: Uint32Array, data: string[]): Fmi3Status` — *Unverified: no doc comment*
<a id="member-settime"></a>
- `setTime(time: number): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getcontinuousstates"></a>
- `getContinuousStates(count: number): Float64Array` — *Unverified: no doc comment*
<a id="member-setcontinuousstates"></a>
- `setContinuousStates(x: Float64Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getderivatives"></a>
- `getDerivatives(count: number): Float64Array` — *Unverified: no doc comment*
<a id="member-geteventindicators"></a>
- `getEventIndicators(count: number): Float64Array` — *Unverified: no doc comment*
<a id="member-entereventmode"></a>
- `enterEventMode(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-newdiscretestates"></a>
- `newDiscreteStates(): FmiEventUpdate` — *Unverified: no doc comment*
<a id="member-entercontinuoustimemode"></a>
- `enterContinuousTimeMode(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-completedintegratorstep"></a>
- `completedIntegratorStep?(noRestore: boolean): { enterEventMode: boolean; terminateSimulation: boolean; }` — *Unverified: no doc comment*

## See Also

[`Fmi3ModelExchange`](Fmi3ModelExchange.md) · [`FmiEventUpdate`](FmiEventUpdate.md) · [`FmiExchangeSettings`](FmiExchangeSettings.md) · [`startFmi2ModelExchange`](startFmi2ModelExchange.md) · [`startFmi3ModelExchange`](startFmi3ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/exchange.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/exchange.ts#L27)

<!-- END GENERATED -->
