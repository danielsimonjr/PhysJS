[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi2Description

# Fmi2Description

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/fmi2.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/fmi/fmi2.ts#L22)

**Usage**

```ts
interface Fmi2Description
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi2Description } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi2Description
```

## Public Members

<a id="member-mode"></a>
- `readonly mode: Fmi2Mode` — *Unverified: no doc comment*
<a id="member-guid"></a>
- `readonly guid: string` — *Unverified: no doc comment*
<a id="member-continuousstates"></a>
- `readonly continuousStates: readonly string[]` — In the order used by getContinuousStates.
<a id="member-eventindicators"></a>
- `readonly eventIndicators: number` — *Unverified: no doc comment*
<a id="member-needscompletedstep"></a>
- `readonly needsCompletedStep: boolean` — *Unverified: no doc comment*
<a id="member-modelname"></a>
- `readonly modelName: string` — *Unverified: no doc comment*
<a id="member-modelidentifier"></a>
- `readonly modelIdentifier: string` — *Unverified: no doc comment*
<a id="member-instantiationtoken"></a>
- `readonly instantiationToken: string` — *Unverified: no doc comment*
<a id="member-variablestep"></a>
- `readonly variableStep: boolean` — *Unverified: no doc comment*
<a id="member-maxoutputderivativeorder"></a>
- `readonly maxOutputDerivativeOrder?: number` — *Unverified: no doc comment*
<a id="member-providesdirectionalderivatives"></a>
- `readonly providesDirectionalDerivatives?: boolean` — *Unverified: no doc comment*
<a id="member-providesadjointderivatives"></a>
- `readonly providesAdjointDerivatives?: boolean` — *Unverified: no doc comment*
<a id="member-haseventmode"></a>
- `readonly hasEventMode?: boolean` — *Unverified: no doc comment*
<a id="member-providesintermediateupdate"></a>
- `readonly providesIntermediateUpdate?: boolean` — *Unverified: no doc comment*
<a id="member-canreturnearlyafterintermediateupdate"></a>
- `readonly canReturnEarlyAfterIntermediateUpdate?: boolean` — *Unverified: no doc comment*
<a id="member-mightreturnearlyfromdostep"></a>
- `readonly mightReturnEarlyFromDoStep?: boolean` — *Unverified: no doc comment*
<a id="member-state"></a>
- `readonly state: boolean` — *Unverified: no doc comment*
<a id="member-serializedstate"></a>
- `readonly serializedState: boolean` — *Unverified: no doc comment*
<a id="member-fixedinternalstepsize"></a>
- `readonly fixedInternalStepSize?: number` — *Unverified: no doc comment*
<a id="member-variables"></a>
- `readonly variables: readonly Fmi3Variable[]` — *Unverified: no doc comment*

## See Also

[`Fmi2Component`](Fmi2Component.md) · [`Fmi2Instance`](Fmi2Instance.md) · [`Fmi2Mode`](Fmi2Mode.md) · [`parseFmi2Description`](parseFmi2Description.md) · [`startFmi2`](startFmi2.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/fmi2.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/fmi/fmi2.ts#L22)

<!-- END GENERATED -->
