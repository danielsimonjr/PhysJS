[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Description

# Fmi3Description

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/description.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/description.ts#L46)

**Usage**

```ts
interface Fmi3Description
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3Description } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3Description
```

## Public Members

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

[`Fmi3ExchangeDescription`](Fmi3ExchangeDescription.md) · [`Fmi3Type`](Fmi3Type.md) · [`Fmi3Variable`](Fmi3Variable.md) · [`FmiXmlNode`](FmiXmlNode.md) · [`parseFmi3Description`](parseFmi3Description.md) · [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/description.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/description.ts#L46)

<!-- END GENERATED -->
