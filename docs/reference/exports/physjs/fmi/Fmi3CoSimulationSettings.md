[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3CoSimulationSettings

# Fmi3CoSimulationSettings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/cosimulation.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/cosimulation.ts#L6)

**Usage**

```ts
interface Fmi3CoSimulationSettings
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3CoSimulationSettings } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3CoSimulationSettings
```

## Public Members

<a id="member-eventmodeused"></a>
- `readonly eventModeUsed?: boolean` — Match the flags supplied at instantiation. Both default to false.
<a id="member-earlyreturnallowed"></a>
- `readonly earlyReturnAllowed?: boolean` — *Unverified: no doc comment*
<a id="member-intermediateupdate"></a>
- `readonly intermediateUpdate?: Fmi3IntermediateUpdate` — Called synchronously for each intermediate update during doStep.
<a id="member-maxsubsteps"></a>
- `readonly maxSubsteps?: number` — Bound doStep calls in one communication interval, including zero-time returns.
<a id="member-maxeventiterations"></a>
- `readonly maxEventIterations?: number` — Bound discrete updates at one event instant.
<a id="member-starttime"></a>
- `readonly startTime?: number` — *Unverified: no doc comment*
<a id="member-stoptime"></a>
- `readonly stopTime?: number` — *Unverified: no doc comment*
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — *Unverified: no doc comment*
<a id="member-structuralparameters"></a>
- `readonly structuralParameters?: Readonly<Record<string, bigint>>` — Override UInt64 structural parameters in configuration mode before initialization.
<a id="member-parameters"></a>
- `readonly parameters?: Readonly<Record<string, Fmi3Array | Fmi3Value>>` — *Unverified: no doc comment*
<a id="member-inputs"></a>
- `readonly inputs?: Readonly<Record<string, Fmi3Array | Fmi3Value>>` — *Unverified: no doc comment*

## See Also

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) · [`exportFmi3Scenario`](exportFmi3Scenario.md) · [`Fmi2Component`](Fmi2Component.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/cosimulation.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/cosimulation.ts#L6)

<!-- END GENERATED -->
