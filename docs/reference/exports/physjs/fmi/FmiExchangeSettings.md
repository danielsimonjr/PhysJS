[PhysJS Reference](../../index.md) / [FMI](index.md) / FmiExchangeSettings

# FmiExchangeSettings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/exchange.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/exchange.ts#L45)

**Usage**

```ts
interface FmiExchangeSettings
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { FmiExchangeSettings } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FmiExchangeSettings
```

## Public Members

<a id="member-maxstep"></a>
- `readonly maxStep: number` — Upper bound on each internal Runge–Kutta step, in seconds.
<a id="member-eventtolerance"></a>
- `readonly eventTolerance?: number` — Absolute tolerance for event times, in seconds. Defaults to 1e-12.
<a id="member-maxsubsteps"></a>
- `readonly maxSubsteps?: number` — Bound continuous steps and event restarts per communication interval.
<a id="member-maxeventiterations"></a>
- `readonly maxEventIterations?: number` — Bound discrete fixed-point iterations at any one event.
<a id="member-starttime"></a>
- `readonly startTime?: number` — *Unverified: no doc comment*
<a id="member-stoptime"></a>
- `readonly stopTime?: number` — *Unverified: no doc comment*
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — *Unverified: no doc comment*
<a id="member-structuralparameters"></a>
- `readonly structuralParameters?: Readonly<Record<string, bigint>>` — Override UInt64 structural parameters in configuration mode before initialization.
<a id="member-parameters"></a>
- `readonly parameters?: Readonly<Record<string, Fmi3Value | Fmi3Array>>` — *Unverified: no doc comment*
<a id="member-inputs"></a>
- `readonly inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>` — *Unverified: no doc comment*

## See Also

[`Fmi2ModelExchange`](Fmi2ModelExchange.md) · [`Fmi3ModelExchange`](Fmi3ModelExchange.md) · [`FmiEventUpdate`](FmiEventUpdate.md) · [`startFmi2ModelExchange`](startFmi2ModelExchange.md) · [`startFmi3ModelExchange`](startFmi3ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/exchange.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/exchange.ts#L45)

<!-- END GENERATED -->
