[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3ModelExchange

# Fmi3ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/exchange.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/exchange.ts#L30)

**Usage**

```ts
interface Fmi3ModelExchange
```

FMI 3 Model Exchange functions, using the Reference FMU WIT names.

## Import

```ts
import type { Fmi3ModelExchange } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3ModelExchange
```

## Public Members

<a id="member-settime"></a>
- `setTime(time: number): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getcontinuousstates"></a>
- `getContinuousStates(count?: number): Float64Array` — *Unverified: no doc comment*
<a id="member-setcontinuousstates"></a>
- `setContinuousStates(x: Float64Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getcontinuousstatederivatives"></a>
- `getContinuousStateDerivatives(count?: number): Float64Array` — *Unverified: no doc comment*
<a id="member-geteventindicators"></a>
- `getEventIndicators(count?: number): Float64Array` — *Unverified: no doc comment*
<a id="member-entereventmode"></a>
- `enterEventMode(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-updatediscretestates"></a>
- `updateDiscreteStates(): FmiEventUpdate & { nextEventTimeDefined: boolean; }` — *Unverified: no doc comment*
<a id="member-entercontinuoustimemode"></a>
- `enterContinuousTimeMode(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-completedintegratorstep"></a>
- `completedIntegratorStep?(noRestore: boolean): { enterEventMode: boolean; terminateSimulation: boolean; }` — *Unverified: no doc comment*
<a id="member-getdirectionalderivative"></a>
- `getDirectionalDerivative?: FmiDerivative` — *Unverified: no doc comment*
<a id="member-getadjointderivative"></a>
- `getAdjointDerivative?: FmiDerivative` — *Unverified: no doc comment*
<a id="member-getoutputderivatives"></a>
- `getOutputDerivatives?(requests: [number, number][], count?: number): Float64Array` — WIT reference/order pairs with optional flattened native result width.
<a id="member-enterconfigurationmode"></a>
- `enterConfigurationMode?(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-exitconfigurationmode"></a>
- `exitConfigurationMode?(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-enterinitializationmode"></a>
- `enterInitializationMode(tolerance: number | undefined, startTime: number, stopTime: number | undefined): Fmi3Status` — *Unverified: no doc comment*
<a id="member-exitinitializationmode"></a>
- `exitInitializationMode(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getfmustate"></a>
- `getFmuState?(): Uint8Array` — *Unverified: no doc comment*
<a id="member-setfmustate"></a>
- `setFmuState?(bytes: Uint8Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-terminate"></a>
- `terminate(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-reset"></a>
- `reset(): Fmi3Status` — *Unverified: no doc comment*
<a id="member-getfloat64"></a>
- `getFloat64(ref: Uint32Array, count?: number): Float64Array` — *Unverified: no doc comment*
<a id="member-getfloat32"></a>
- `getFloat32?(ref: Uint32Array, count?: number): Float32Array` — *Unverified: no doc comment*
<a id="member-getint8"></a>
- `getInt8?(ref: Uint32Array, count?: number): Int8Array` — *Unverified: no doc comment*
<a id="member-getuint8"></a>
- `getUint8?(ref: Uint32Array, count?: number): Uint8Array` — *Unverified: no doc comment*
<a id="member-getint16"></a>
- `getInt16?(ref: Uint32Array, count?: number): Int16Array` — *Unverified: no doc comment*
<a id="member-getuint16"></a>
- `getUint16?(ref: Uint32Array, count?: number): Uint16Array` — *Unverified: no doc comment*
<a id="member-getint32"></a>
- `getInt32?(ref: Uint32Array, count?: number): Int32Array` — *Unverified: no doc comment*
<a id="member-getuint32"></a>
- `getUint32?(ref: Uint32Array, count?: number): Uint32Array` — *Unverified: no doc comment*
<a id="member-getint64"></a>
- `getInt64?(ref: Uint32Array, count?: number): BigInt64Array` — *Unverified: no doc comment*
<a id="member-getuint64"></a>
- `getUint64?(ref: Uint32Array, count?: number): BigUint64Array` — *Unverified: no doc comment*
<a id="member-getboolean"></a>
- `getBoolean?(ref: Uint32Array, count?: number): boolean[]` — *Unverified: no doc comment*
<a id="member-getstring"></a>
- `getString?(ref: Uint32Array, count?: number): string[]` — *Unverified: no doc comment*
<a id="member-getbinary"></a>
- `getBinary?(ref: Uint32Array, count?: number): Uint8Array[]` — *Unverified: no doc comment*
<a id="member-setfloat64"></a>
- `setFloat64(ref: Uint32Array, data: Float64Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setfloat32"></a>
- `setFloat32?(ref: Uint32Array, data: Float32Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setint8"></a>
- `setInt8?(ref: Uint32Array, data: Int8Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setuint8"></a>
- `setUint8?(ref: Uint32Array, data: Uint8Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setint16"></a>
- `setInt16?(ref: Uint32Array, data: Int16Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setuint16"></a>
- `setUint16?(ref: Uint32Array, data: Uint16Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setint32"></a>
- `setInt32?(ref: Uint32Array, data: Int32Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setuint32"></a>
- `setUint32?(ref: Uint32Array, data: Uint32Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setint64"></a>
- `setInt64?(ref: Uint32Array, data: BigInt64Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setuint64"></a>
- `setUint64?(ref: Uint32Array, data: BigUint64Array): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setboolean"></a>
- `setBoolean?(ref: Uint32Array, data: boolean[]): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setstring"></a>
- `setString?(ref: Uint32Array, data: string[]): Fmi3Status` — *Unverified: no doc comment*
<a id="member-setbinary"></a>
- `setBinary?(ref: Uint32Array, data: Uint8Array[]): Fmi3Status` — *Unverified: no doc comment*

## See Also

[`Fmi2ModelExchange`](Fmi2ModelExchange.md) · [`FmiEventUpdate`](FmiEventUpdate.md) · [`FmiExchangeSettings`](FmiExchangeSettings.md) · [`startFmi2ModelExchange`](startFmi2ModelExchange.md) · [`startFmi3ModelExchange`](startFmi3ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/exchange.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/exchange.ts#L30)

<!-- END GENERATED -->
