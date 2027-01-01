[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi2Instance

# Fmi2Instance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/fmi2.ts:140`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/fmi2.ts#L140)

**Usage**

```ts
interface Fmi2Instance
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi2Instance } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi2Instance
```

## Public Members

<a id="member-dostep"></a>
- `doStep(time: number, dt: number, noSetStatePriorToCurrentPoint: boolean): Fmi3Status` — Synchronous completion only. The binding must not start asynchronous work.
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

## See Also

[`Fmi2Component`](Fmi2Component.md) · [`Fmi2Description`](Fmi2Description.md) · [`Fmi2Mode`](Fmi2Mode.md) · [`parseFmi2Description`](parseFmi2Description.md) · [`startFmi2`](startFmi2.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/fmi2.ts#L140`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/fmi2.ts#L140)

<!-- END GENERATED -->
