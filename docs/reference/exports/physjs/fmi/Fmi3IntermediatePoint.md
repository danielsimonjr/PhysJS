[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3IntermediatePoint

# Fmi3IntermediatePoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/intermediate.ts:12`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/intermediate.ts#L12)

**Usage**

```ts
interface Fmi3IntermediatePoint
```

Data supplied by the FMU while it is in Intermediate Update Mode.

## Import

```ts
import type { Fmi3IntermediatePoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3IntermediatePoint
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-setrequested"></a>
- `readonly setRequested: boolean` — *Unverified: no doc comment*
<a id="member-getallowed"></a>
- `readonly getAllowed: boolean` — *Unverified: no doc comment*
<a id="member-stepfinished"></a>
- `readonly stepFinished: boolean` — *Unverified: no doc comment*
<a id="member-canreturnearly"></a>
- `readonly canReturnEarly: boolean` — *Unverified: no doc comment*

## See Also

[`Fmi3IntermediateBinding`](Fmi3IntermediateBinding.md) · [`fmi3IntermediateReferences`](fmi3IntermediateReferences.md) · [`Fmi3IntermediateResponse`](Fmi3IntermediateResponse.md) · [`Fmi3IntermediateSample`](Fmi3IntermediateSample.md) · [`Fmi3IntermediateUpdate`](Fmi3IntermediateUpdate.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/intermediate.ts#L12`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/intermediate.ts#L12)

<!-- END GENERATED -->
